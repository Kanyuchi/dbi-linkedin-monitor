const chalk = require('chalk');
const fs = require('fs');
const path = require('path');

const config = require('./config/config');

class ConfigTester {
  constructor() {
    this.errors = [];
    this.warnings = [];
  }

  async runAllTests() {
    console.log(chalk.blue.bold('\n🧪 Configuration Tests\n'));

    const tests = [
      { name: 'Environment Variables', fn: this.testEnvironmentVariables.bind(this) },
      { name: 'LinkedIn Profiles', fn: this.testLinkedInProfiles.bind(this) },
      { name: 'File Paths', fn: this.testFilePaths.bind(this) },
      { name: 'Schedule Configuration', fn: this.testScheduleConfig.bind(this) },
      { name: 'Processing Settings', fn: this.testProcessingSettings.bind(this) },
      { name: 'Dashboard Settings', fn: this.testDashboardSettings.bind(this) }
    ];

    let passed = 0;
    let failed = 0;

    for (const test of tests) {
      console.log(chalk.blue(`🔬 Running: ${test.name}`));
      
      try {
        await test.fn();
        console.log(chalk.green(`   ✅ ${test.name} passed\n`));
        passed++;
      } catch (error) {
        console.log(chalk.red(`   ❌ ${test.name} failed: ${error.message}\n`));
        failed++;
        this.errors.push(`${test.name}: ${error.message}`);
      }
    }

    this.showSummary(tests.length, passed, failed);
  }

  testEnvironmentVariables() {
    console.log(chalk.gray('   Checking environment variables...'));

    // Check for required environment variables
    const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
    const missing = [];

    for (const envVar of required) {
      if (!process.env[envVar]) {
        missing.push(envVar);
      } else {
        console.log(chalk.gray(`     ✓ ${envVar} is set`));
      }
    }

    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    // Validate Supabase URL format
    if (!process.env.SUPABASE_URL.includes('supabase.co')) {
      this.warnings.push('SUPABASE_URL does not appear to be a valid Supabase URL');
    }

    // Check optional environment variables
    const optional = ['DOWNLOAD_PATH', 'BACKUP_PATH', 'DASHBOARD_PORT'];
    for (const envVar of optional) {
      if (process.env[envVar]) {
        console.log(chalk.gray(`     ○ ${envVar} is set`));
      }
    }
  }

  testLinkedInProfiles() {
    console.log(chalk.gray('   Validating LinkedIn profiles...'));

    if (!config.LINKEDIN_PROFILES || !Array.isArray(config.LINKEDIN_PROFILES)) {
      throw new Error('LINKEDIN_PROFILES is not defined or not an array');
    }

    if (config.LINKEDIN_PROFILES.length === 0) {
      throw new Error('No LinkedIn profiles configured');
    }

    console.log(chalk.gray(`     Found ${config.LINKEDIN_PROFILES.length} profiles`));

    // Validate each profile
    config.LINKEDIN_PROFILES.forEach((profile, index) => {
      const profileNum = index + 1;

      // Check required fields
      if (!profile.id) {
        throw new Error(`Profile ${profileNum}: missing 'id' field`);
      }
      if (!profile.name) {
        throw new Error(`Profile ${profileNum}: missing 'name' field`);
      }
      if (!profile.url) {
        throw new Error(`Profile ${profileNum}: missing 'url' field`);
      }

      // Validate URL format
      if (!profile.url.includes('linkedin.com')) {
        throw new Error(`Profile ${profileNum}: invalid LinkedIn URL: ${profile.url}`);
      }

      // Check profile type
      if (profile.type && !['individual', 'company'].includes(profile.type)) {
        this.warnings.push(`Profile ${profileNum}: unknown type '${profile.type}'`);
      }

      console.log(chalk.gray(`     ✓ Profile ${profileNum}: ${profile.name} (${profile.type || 'unknown type'})`));
    });

    // Check for duplicate IDs
    const ids = config.LINKEDIN_PROFILES.map(p => p.id);
    const uniqueIds = new Set(ids);
    if (ids.length !== uniqueIds.size) {
      throw new Error('Duplicate profile IDs found');
    }
  }

  testFilePaths() {
    console.log(chalk.gray('   Checking file paths...'));

    const paths = [
      { name: 'DOWNLOAD_PATH', path: config.DOWNLOAD_PATH },
      { name: 'BACKUP_PATH', path: config.BACKUP_PATH },
      { name: 'LOGS_PATH', path: config.LOGS_PATH }
    ];

    for (const pathConfig of paths) {
      if (!pathConfig.path) {
        throw new Error(`${pathConfig.name} is not configured`);
      }

      const absolutePath = path.resolve(pathConfig.path);
      
      try {
        // Try to create directory if it doesn't exist
        if (!fs.existsSync(absolutePath)) {
          fs.mkdirSync(absolutePath, { recursive: true });
          console.log(chalk.gray(`     ✓ Created ${pathConfig.name}: ${pathConfig.path}`));
        } else {
          console.log(chalk.gray(`     ✓ ${pathConfig.name} exists: ${pathConfig.path}`));
        }

        // Check if directory is writable
        fs.accessSync(absolutePath, fs.constants.W_OK);
        
      } catch (error) {
        throw new Error(`${pathConfig.name} (${pathConfig.path}) is not accessible: ${error.message}`);
      }
    }
  }

  testScheduleConfig() {
    console.log(chalk.gray('   Validating schedule configuration...'));

    if (!config.SCHEDULE) {
      throw new Error('SCHEDULE configuration is missing');
    }

    // Check cron expression
    if (!config.SCHEDULE.cron) {
      throw new Error('Schedule cron expression is missing');
    }

    // Basic cron validation (5 parts separated by spaces)
    const cronParts = config.SCHEDULE.cron.split(' ');
    if (cronParts.length !== 5) {
      throw new Error(`Invalid cron expression: ${config.SCHEDULE.cron} (should have 5 parts)`);
    }

    console.log(chalk.gray(`     ✓ Cron expression: ${config.SCHEDULE.cron}`));
    console.log(chalk.gray(`     ✓ Schedule enabled: ${config.SCHEDULE.enabled}`));

    if (config.SCHEDULE.timezone) {
      console.log(chalk.gray(`     ✓ Timezone: ${config.SCHEDULE.timezone}`));
    }
  }

  testProcessingSettings() {
    console.log(chalk.gray('   Checking processing settings...'));

    if (!config.PROCESSING) {
      throw new Error('PROCESSING configuration is missing');
    }

    const requiredSettings = ['batchSize', 'maxRetries', 'retryDelay'];
    for (const setting of requiredSettings) {
      if (config.PROCESSING[setting] === undefined) {
        throw new Error(`Processing setting '${setting}' is missing`);
      }

      if (typeof config.PROCESSING[setting] !== 'number') {
        throw new Error(`Processing setting '${setting}' should be a number`);
      }

      console.log(chalk.gray(`     ✓ ${setting}: ${config.PROCESSING[setting]}`));
    }

    // Validate reasonable values
    if (config.PROCESSING.batchSize < 1 || config.PROCESSING.batchSize > 1000) {
      this.warnings.push('batchSize should be between 1 and 1000');
    }

    if (config.PROCESSING.maxRetries < 1 || config.PROCESSING.maxRetries > 10) {
      this.warnings.push('maxRetries should be between 1 and 10');
    }
  }

  testDashboardSettings() {
    console.log(chalk.gray('   Validating dashboard settings...'));

    if (!config.DASHBOARD) {
      throw new Error('DASHBOARD configuration is missing');
    }

    // Check port
    if (!config.DASHBOARD.port) {
      throw new Error('Dashboard port is not configured');
    }

    const port = parseInt(config.DASHBOARD.port);
    if (isNaN(port) || port < 1 || port > 65535) {
      throw new Error(`Invalid dashboard port: ${config.DASHBOARD.port}`);
    }

    console.log(chalk.gray(`     ✓ Dashboard port: ${port}`));

    // Check other settings
    if (config.DASHBOARD.refreshInterval !== undefined) {
      if (typeof config.DASHBOARD.refreshInterval !== 'number') {
        this.warnings.push('refreshInterval should be a number');
      } else {
        console.log(chalk.gray(`     ✓ Refresh interval: ${config.DASHBOARD.refreshInterval}ms`));
      }
    }

    if (config.DASHBOARD.maxPostsToShow !== undefined) {
      if (typeof config.DASHBOARD.maxPostsToShow !== 'number') {
        this.warnings.push('maxPostsToShow should be a number');
      } else {
        console.log(chalk.gray(`     ✓ Max posts to show: ${config.DASHBOARD.maxPostsToShow}`));
      }
    }
  }

  showSummary(total, passed, failed) {
    console.log(chalk.blue('═'.repeat(50)));
    console.log(chalk.white(`Configuration tests run: ${total}`));
    console.log(chalk.green(`Passed: ${passed}`));
    console.log(chalk.red(`Failed: ${failed}`));

    if (this.warnings.length > 0) {
      console.log(chalk.yellow(`Warnings: ${this.warnings.length}`));
      console.log(chalk.yellow('\n⚠️  Warnings:'));
      this.warnings.forEach(warning => {
        console.log(chalk.yellow(`   - ${warning}`));
      });
    }

    if (failed === 0) {
      console.log(chalk.green.bold('\n🎉 Configuration is valid!'));
      if (this.warnings.length > 0) {
        console.log(chalk.yellow('Note: There are some warnings to review.'));
      }
    } else {
      console.log(chalk.red.bold('\n❌ Configuration has errors:'));
      this.errors.forEach(error => {
        console.log(chalk.red(`   - ${error}`));
      });
    }

    console.log(chalk.blue('═'.repeat(50)));
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new ConfigTester();
  
  tester.runAllTests().catch(error => {
    console.error(chalk.red('Fatal configuration test error:'), error);
    process.exit(1);
  });
}

module.exports = ConfigTester;