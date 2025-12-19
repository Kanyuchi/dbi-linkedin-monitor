#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { nameToManagerId } = require('../src/utils/manager-mapping');

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

function validateCompleteness(report) {
  const issues = { errors: [], warnings: [], info: [] };

  // Check 1: Expected number of profiles (11 DBI team members)
  if (report.profiles.length !== 11) {
    issues.errors.push(`Expected 11 profiles, found ${report.profiles.length}`);
  } else {
    issues.info.push(`All 11 profiles present`);
  }

  // Check 2: All profiles have required fields
  report.profiles.forEach(profile => {
    if (!profile.name) {
      issues.errors.push(`Profile missing 'name' field`);
    }
    if (!profile.urn) {
      issues.errors.push(`${profile.name || 'Unknown'}: Missing 'urn' field`);
    }
    if (!profile.profile_url) {
      issues.warnings.push(`${profile.name}: Missing 'profile_url' field`);
    }
  });

  return issues;
}

function validateEngagementMetrics(report) {
  const issues = { errors: [], warnings: [], info: [] };

  // Calculate average engagement for comparison
  const engagements = report.profiles
    .filter(p => p.total_engagement > 0)
    .map(p => p.total_engagement);

  const avgEngagement = engagements.length > 0
    ? engagements.reduce((sum, e) => sum + e, 0) / engagements.length
    : 0;

  const maxEngagement = Math.max(...engagements, 0);

  // Check each profile
  report.profiles.forEach(profile => {
    const postKey = `week${report.week}_posts`;
    const postCount = profile[postKey] || 0;

    // Check 1: Posts with zero engagement (possible parsing error)
    if (postCount > 0 && profile.total_engagement === 0) {
      issues.warnings.push(
        `${profile.name}: Has ${postCount} post(s) but 0 engagement - possible parsing error`
      );
    }

    // Check 2: Unusually high engagement (viral content or error)
    if (profile.total_engagement > 5000) {
      issues.warnings.push(
        `${profile.name}: Very high engagement (${profile.total_engagement}) - verify this is correct`
      );
    }

    // Check 3: Engagement significantly above average (3x)
    if (avgEngagement > 0 && profile.total_engagement > avgEngagement * 3 && profile.total_engagement < 5000) {
      issues.info.push(
        `${profile.name}: Engagement (${profile.total_engagement}) is 3x above average (${Math.round(avgEngagement)}) - possible viral content`
      );
    }

    // Check 4: Negative engagement values (should never happen)
    if (profile.likes < 0 || profile.comments < 0 || profile.shares < 0) {
      issues.errors.push(
        `${profile.name}: Negative engagement values detected (L:${profile.likes}, C:${profile.comments}, S:${profile.shares})`
      );
    }

    // Check 5: Engagement sum mismatch
    const calculatedTotal = (profile.likes || 0) + (profile.comments || 0) + (profile.shares || 0);
    if (calculatedTotal !== profile.total_engagement) {
      issues.errors.push(
        `${profile.name}: Engagement sum mismatch (${calculatedTotal} vs ${profile.total_engagement})`
      );
    }

    // Check 6: Unusually high post count
    if (postCount > 10) {
      issues.warnings.push(
        `${profile.name}: Very high post count (${postCount}) - verify week filtering is correct`
      );
    }
  });

  return issues;
}

function validateFollowerData(report) {
  const issues = { errors: [], warnings: [], info: [] };

  let totalWithFollowers = 0;
  let totalWithFollowerChange = 0;

  report.profiles.forEach(profile => {
    // Check 1: Missing follower data
    if (!profile.followers || profile.followers === 0) {
      issues.warnings.push(
        `${profile.name}: Missing or zero follower count`
      );
    } else {
      totalWithFollowers++;
    }

    // Check 2: Unusual follower changes
    if (profile.follower_change !== undefined && profile.follower_change !== 0) {
      totalWithFollowerChange++;

      if (profile.follower_change < -50) {
        issues.warnings.push(
          `${profile.name}: Large follower decrease (${profile.follower_change}) - verify this is correct`
        );
      }

      if (profile.follower_change > 200) {
        issues.warnings.push(
          `${profile.name}: Large follower increase (+${profile.follower_change}) - possible viral content or error`
        );
      }

      // Check for extreme changes (>10% of total followers)
      if (profile.followers > 0) {
        const changePercent = Math.abs(profile.follower_change / profile.followers) * 100;
        if (changePercent > 10) {
          issues.warnings.push(
            `${profile.name}: Follower change >10% (${changePercent.toFixed(1)}%) - verify accuracy`
          );
        }
      }
    }

    // Check 3: Suspiciously round follower numbers (might indicate estimation)
    if (profile.followers && profile.followers > 1000 && profile.followers % 100 === 0) {
      issues.info.push(
        `${profile.name}: Follower count is round number (${profile.followers}) - verify if exact count`
      );
    }
  });

  if (totalWithFollowers < report.profiles.length) {
    issues.warnings.push(
      `Only ${totalWithFollowers} of ${report.profiles.length} profiles have follower data`
    );
  }

  return issues;
}

function validateManagerMappings(report) {
  const issues = { errors: [], warnings: [], info: [] };

  report.profiles.forEach(profile => {
    const managerId = nameToManagerId[profile.name];

    if (!managerId) {
      issues.errors.push(
        `${profile.name}: No manager_id mapping found in nameToManagerId - dashboard upload will fail`
      );
    } else {
      // Verify manager_id format (should be lowercase-with-hyphens)
      if (!/^[a-z-]+$/.test(managerId)) {
        issues.warnings.push(
          `${profile.name}: manager_id '${managerId}' has unusual format`
        );
      }
    }
  });

  return issues;
}

function validateDateRanges(report) {
  const issues = { errors: [], warnings: [], info: [] };

  // Check date range format
  if (!report.date_range || !report.date_range.start || !report.date_range.end) {
    issues.errors.push(`Missing or incomplete date_range in report`);
    return issues;
  }

  const startDate = new Date(report.date_range.start);
  const endDate = new Date(report.date_range.end);

  // Check 1: Valid dates
  if (isNaN(startDate.getTime())) {
    issues.errors.push(`Invalid start date: ${report.date_range.start}`);
  }
  if (isNaN(endDate.getTime())) {
    issues.errors.push(`Invalid end date: ${report.date_range.end}`);
  }

  if (issues.errors.length > 0) return issues;

  // Check 2: Date order
  if (startDate >= endDate) {
    issues.errors.push(`Start date (${report.date_range.start}) is not before end date (${report.date_range.end})`);
  }

  // Check 3: Week duration (should be ~7 days)
  const durationDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
  if (Math.abs(durationDays - 6) > 1) {
    issues.warnings.push(
      `Date range duration is ${durationDays.toFixed(1)} days (expected ~6 days for Mon-Sun week)`
    );
  }

  // Check 4: Week should start on Monday
  if (startDate.getDay() !== 1) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    issues.warnings.push(
      `Week starts on ${dayNames[startDate.getDay()]} instead of Monday - verify ISO week calculation`
    );
  }

  // Check 5: Week should end on Sunday
  if (endDate.getDay() !== 0) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    issues.warnings.push(
      `Week ends on ${dayNames[endDate.getDay()]} instead of Sunday - verify ISO week calculation`
    );
  }

  return issues;
}

function validateDuplicates(report) {
  const issues = { errors: [], warnings: [], info: [] };

  // Check for duplicate profiles by name
  const namesSeen = new Set();
  report.profiles.forEach(profile => {
    if (namesSeen.has(profile.name)) {
      issues.errors.push(`Duplicate profile found: ${profile.name}`);
    }
    namesSeen.add(profile.name);
  });

  // Check for duplicate profiles by URN
  const urnsSeen = new Set();
  report.profiles.forEach(profile => {
    if (urnsSeen.has(profile.urn)) {
      issues.errors.push(`Duplicate URN found: ${profile.urn}`);
    }
    urnsSeen.add(profile.urn);
  });

  return issues;
}

function validateReshareFiltering(report) {
  const issues = { errors: [], warnings: [], info: [] };

  let totalReshares = 0;
  let profilesWithReshares = 0;

  report.profiles.forEach(profile => {
    const postKey = `week${report.week}_posts`;
    const postCount = profile[postKey] || 0;
    const resharesExcluded = profile.reshares_excluded || 0;

    if (resharesExcluded > 0) {
      totalReshares += resharesExcluded;
      profilesWithReshares++;

      // Check for unusual ratios
      if (resharesExcluded > postCount && postCount > 0) {
        issues.info.push(
          `${profile.name}: More reshares (${resharesExcluded}) than original posts (${postCount})`
        );
      }

      // Check if ALL posts were reshares
      if (resharesExcluded > 0 && postCount === 0) {
        issues.info.push(
          `${profile.name}: All ${resharesExcluded} post(s) were reshares (no original content)`
        );
      }
    }
  });

  if (totalReshares > 0) {
    issues.info.push(
      `Total of ${totalReshares} reshares excluded across ${profilesWithReshares} profile(s)`
    );
  }

  return issues;
}

// ============================================================================
// MAIN VALIDATION RUNNER
// ============================================================================

function runAllValidations(report) {
  const allIssues = {
    errors: [],
    warnings: [],
    info: []
  };

  const validations = [
    { name: 'Data Completeness', fn: validateCompleteness },
    { name: 'Engagement Metrics', fn: validateEngagementMetrics },
    { name: 'Follower Data', fn: validateFollowerData },
    { name: 'Manager Mappings', fn: validateManagerMappings },
    { name: 'Date Ranges', fn: validateDateRanges },
    { name: 'Duplicates', fn: validateDuplicates },
    { name: 'Reshare Filtering', fn: validateReshareFiltering }
  ];

  console.log(chalk.blue('━'.repeat(70)));
  console.log(chalk.blue.bold('RUNNING DATA VALIDATION CHECKS'));
  console.log(chalk.blue('━'.repeat(70)));
  console.log('');

  validations.forEach(validation => {
    console.log(chalk.white(`Checking ${validation.name}...`));
    const issues = validation.fn(report);

    allIssues.errors.push(...issues.errors);
    allIssues.warnings.push(...issues.warnings);
    allIssues.info.push(...issues.info);

    if (issues.errors.length > 0) {
      console.log(chalk.red(`   ❌ ${issues.errors.length} error(s)`));
    } else if (issues.warnings.length > 0) {
      console.log(chalk.yellow(`   ⚠️  ${issues.warnings.length} warning(s)`));
    } else {
      console.log(chalk.green(`   ✅ Passed`));
    }
  });

  console.log('');
  return allIssues;
}

function printValidationReport(issues) {
  console.log(chalk.blue('━'.repeat(70)));
  console.log(chalk.blue.bold('VALIDATION REPORT'));
  console.log(chalk.blue('━'.repeat(70)));
  console.log('');

  if (issues.errors.length > 0) {
    console.log(chalk.red.bold('❌ ERRORS:'));
    issues.errors.forEach(error => {
      console.log(chalk.red(`   - ${error}`));
    });
    console.log('');
  }

  if (issues.warnings.length > 0) {
    console.log(chalk.yellow.bold('⚠️  WARNINGS:'));
    issues.warnings.forEach(warning => {
      console.log(chalk.yellow(`   - ${warning}`));
    });
    console.log('');
  }

  if (issues.info.length > 0) {
    console.log(chalk.cyan.bold('ℹ️  INFORMATION:'));
    issues.info.forEach(info => {
      console.log(chalk.cyan(`   - ${info}`));
    });
    console.log('');
  }

  // Overall status
  console.log(chalk.blue('─'.repeat(70)));
  if (issues.errors.length === 0 && issues.warnings.length === 0) {
    console.log(chalk.green.bold('✅ ALL CHECKS PASSED - Data is ready for upload'));
  } else if (issues.errors.length === 0) {
    console.log(chalk.yellow.bold(`⚠️  ${issues.warnings.length} WARNING(S) - Review before upload`));
  } else {
    console.log(chalk.red.bold(`❌ ${issues.errors.length} ERROR(S) - Fix before upload`));
  }
  console.log(chalk.blue('─'.repeat(70)));
  console.log('');

  return issues.errors.length === 0;
}

// ============================================================================
// CLI INTERFACE
// ============================================================================

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(chalk.yellow('Usage: node validate-week-data.js <week_number>'));
    console.log(chalk.gray('   or: node validate-week-data.js /path/to/WEEK_XX_COMPLETE_REPORT.json'));
    console.log('');
    console.log(chalk.white('Examples:'));
    console.log(chalk.gray('   node validate-week-data.js 50'));
    console.log(chalk.gray('   node validate-week-data.js profile_downloads/WEEK_50_COMPLETE_REPORT.json'));
    console.log('');
    process.exit(1);
  }

  let reportPath;
  const arg = args[0];

  // Check if argument is a file path
  if (arg.includes('/') || arg.includes('\\') || arg.endsWith('.json')) {
    reportPath = arg;
  } else {
    // Assume it's a week number
    const weekNumber = parseInt(arg);
    if (isNaN(weekNumber)) {
      console.error(chalk.red('❌ Invalid week number or file path'));
      process.exit(1);
    }
    reportPath = path.join(__dirname, '..', 'profile_downloads', `WEEK_${weekNumber}_COMPLETE_REPORT.json`);
  }

  // Check if file exists
  if (!fs.existsSync(reportPath)) {
    console.error(chalk.red(`❌ File not found: ${reportPath}`));
    console.log(chalk.yellow('\nPlease ensure the COMPLETE_REPORT.json file exists.'));
    console.log(chalk.gray('   Run process-week-unified.js first to generate the report.'));
    console.log('');
    process.exit(1);
  }

  console.log(chalk.cyan('╔══════════════════════════════════════════════════════════════════════╗'));
  console.log(chalk.cyan('║                                                                      ║'));
  console.log(chalk.cyan('║              📋 LinkedIn Week Data Validation Tool                   ║'));
  console.log(chalk.cyan('║                                                                      ║'));
  console.log(chalk.cyan('╚══════════════════════════════════════════════════════════════════════╝'));
  console.log('');

  try {
    // Load report
    console.log(chalk.white(`Loading: ${path.basename(reportPath)}\n`));
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));

    console.log(chalk.gray(`Week ${report.week}, ${report.year}`));
    console.log(chalk.gray(`Date range: ${report.date_range.start} to ${report.date_range.end}`));
    console.log(chalk.gray(`Profiles: ${report.profiles.length}`));
    console.log('');

    // Run all validations
    const issues = runAllValidations(report);

    // Print report
    const passed = printValidationReport(issues);

    // Exit with appropriate code
    if (passed && issues.warnings.length === 0) {
      process.exit(0);
    } else if (passed) {
      process.exit(1); // Warnings present
    } else {
      process.exit(2); // Errors present
    }

  } catch (error) {
    console.error('');
    console.error(chalk.red('━'.repeat(70)));
    console.error(chalk.red.bold('❌ VALIDATION ERROR'));
    console.error(chalk.red('━'.repeat(70)));
    console.error(chalk.red(error.message));
    console.error('');
    process.exit(3);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  runAllValidations,
  validateCompleteness,
  validateEngagementMetrics,
  validateFollowerData,
  validateManagerMappings,
  validateDateRanges,
  validateDuplicates,
  validateReshareFiltering
};
