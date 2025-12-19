const fs = require('fs');
const path = require('path');

const profileDownloads = path.join(__dirname, 'profile_downloads');

console.log('='.repeat(70));
console.log('MERGING WEEK 50 DATA');
console.log('='.repeat(70));
console.log('Combining engagement data with follower counts...\n');

// Load the three required files
let extracted, week50Followers, week49Followers;

try {
  const extractedPath = path.join(profileDownloads, 'WEEK_50_EXTRACTED.json');
  const week50FollowersPath = path.join(profileDownloads, 'WEEK_50_FOLLOWER_COUNTS.json');
  const week49FollowersPath = path.join(profileDownloads, 'archive', 'week-49', 'WEEK_49_FOLLOWER_COUNTS.json');

  console.log('📖 Loading data files...');
  console.log(`  - ${extractedPath}`);
  console.log(`  - ${week50FollowersPath}`);
  console.log(`  - ${week49FollowersPath}`);
  console.log('');

  extracted = JSON.parse(fs.readFileSync(extractedPath, 'utf-8'));
  week50Followers = JSON.parse(fs.readFileSync(week50FollowersPath, 'utf-8'));
  week49Followers = JSON.parse(fs.readFileSync(week49FollowersPath, 'utf-8'));

  console.log(`✅ Loaded ${extracted.length} profiles from EXTRACTED`);
  console.log(`✅ Loaded ${Object.keys(week50Followers).length} profiles from WEEK_50_FOLLOWER_COUNTS`);
  console.log(`✅ Loaded ${Object.keys(week49Followers).length} profiles from WEEK_49_FOLLOWER_COUNTS`);
  console.log('');
} catch (error) {
  console.error('❌ Error loading files:', error.message);
  console.error('\nPlease ensure these files exist:');
  console.error('  - profile_downloads/WEEK_50_EXTRACTED.json');
  console.error('  - profile_downloads/WEEK_50_FOLLOWER_COUNTS.json');
  console.error('  - profile_downloads/archive/week-49/WEEK_49_FOLLOWER_COUNTS.json');
  process.exit(1);
}

// Merge data for each profile
const profiles = [];
let totalFollowers = 0;
let totalFollowerChange = 0;
let profilesWithFollowerData = 0;
let profilesMissingFollowerData = [];

console.log('🔄 Merging profile data...\n');

extracted.forEach(profile => {
  const name = profile.name;

  // Get Week 50 follower data
  const week50Data = week50Followers[name];
  if (!week50Data) {
    console.warn(`⚠️  Warning: No Week 50 follower data for ${name}`);
    profilesMissingFollowerData.push(name);
  }

  // Get Week 49 follower data (for calculating change)
  const week49Data = week49Followers[name];
  if (!week49Data) {
    console.warn(`⚠️  Warning: No Week 49 follower data for ${name} (cannot calculate follower_change)`);
  }

  // Calculate follower_change
  const currentFollowers = week50Data ? week50Data.followers : 0;
  const previousFollowers = week49Data ? week49Data.followers : 0;
  const followerChange = currentFollowers - previousFollowers;

  if (week50Data) {
    totalFollowers += currentFollowers;
    totalFollowerChange += followerChange;
    profilesWithFollowerData++;
  }

  // Merge all data
  const mergedProfile = {
    name: profile.name,
    urn: profile.urn,
    profile_url: profile.profile_url,
    week50_posts: profile.week50_posts,
    reshares_excluded: profile.reshares_excluded || 0,
    likes: profile.likes,
    comments: profile.comments,
    shares: profile.shares,
    total_engagement: profile.total_engagement,
    followers: currentFollowers,
    follower_change: followerChange
  };

  profiles.push(mergedProfile);

  // Log profile summary
  console.log(`✅ ${name.padEnd(25)} Posts: ${String(profile.week50_posts).padStart(2)}, Engagement: ${String(profile.total_engagement).padStart(4)}, Followers: ${String(currentFollowers).padStart(5)} (${followerChange >= 0 ? '+' : ''}${followerChange})`);
});

// Sort profiles alphabetically
profiles.sort((a, b) => a.name.localeCompare(b.name));

// Calculate team totals
const teamTotals = {
  posts: profiles.reduce((sum, p) => sum + p.week50_posts, 0),
  likes: profiles.reduce((sum, p) => sum + p.likes, 0),
  comments: profiles.reduce((sum, p) => sum + p.comments, 0),
  shares: profiles.reduce((sum, p) => sum + p.shares, 0),
  total_engagement: profiles.reduce((sum, p) => sum + p.total_engagement, 0),
  followers: totalFollowers,
  follower_change: totalFollowerChange,
  reshares_excluded: profiles.reduce((sum, p) => sum + (p.reshares_excluded || 0), 0)
};

// Create complete report
const completeReport = {
  week: 50,
  year: 2024,
  date_range: {
    start: '2024-12-09',
    end: '2024-12-15'
  },
  extraction_date: '2024-12-15',
  profiles: profiles,
  team_totals: teamTotals,
  notes: [
    'Week 50 metrics represent engagement on posts published Dec 9 - Dec 15, 2024 only',
    'Reshares excluded from post counts and engagement calculations',
    `Net team follower growth: ${totalFollowerChange >= 0 ? '+' : ''}${totalFollowerChange} followers`,
    `${profilesWithFollowerData} of ${profiles.length} profiles have complete follower data`
  ]
};

// Add warnings if there are missing follower data
if (profilesMissingFollowerData.length > 0) {
  completeReport.notes.push(`Missing Week 50 follower data for: ${profilesMissingFollowerData.join(', ')}`);
}

// Save complete report
const outputPath = path.join(profileDownloads, 'WEEK_50_COMPLETE_REPORT.json');
fs.writeFileSync(outputPath, JSON.stringify(completeReport, null, 2));

console.log('');
console.log('='.repeat(70));
console.log('WEEK 50 COMPLETE REPORT');
console.log('='.repeat(70));
console.log(`Total profiles: ${profiles.length}`);
console.log(`Total posts: ${teamTotals.posts}`);
console.log(`Total reshares excluded: ${teamTotals.reshares_excluded}`);
console.log(`Total engagement: ${teamTotals.total_engagement} (${teamTotals.likes}L + ${teamTotals.comments}C + ${teamTotals.shares}S)`);
console.log(`Total followers: ${teamTotals.followers.toLocaleString()}`);
console.log(`Follower change: ${totalFollowerChange >= 0 ? '+' : ''}${totalFollowerChange}`);
console.log('');

if (profilesMissingFollowerData.length > 0) {
  console.log('⚠️  WARNINGS:');
  console.log(`   ${profilesMissingFollowerData.length} profile(s) missing Week 50 follower data:`);
  profilesMissingFollowerData.forEach(name => {
    console.log(`   - ${name}`);
  });
  console.log('');
}

console.log(`✅ Complete report saved to: ${outputPath}`);
console.log('');
console.log('Next steps:');
console.log('1. Review WEEK_50_COMPLETE_REPORT.json for accuracy');
console.log('2. Run: node upload-week50.js');
console.log('3. Run: node upload-week50-to-dashboard.js');
console.log('4. Verify dashboard at https://dbilpd.netlify.app');
console.log('');
