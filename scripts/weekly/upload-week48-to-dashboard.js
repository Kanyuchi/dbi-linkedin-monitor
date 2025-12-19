const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const { nameToManagerId } = require('./src/utils/manager-mapping');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration. Check .env file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function uploadWeek48ToDashboard() {
  console.log('📊 Loading Week 48 data for dashboard upload...\n');

  // Try to load COMPLETE_REPORT first, fall back to EXTRACTED if not available
  let report;
  const completeReportPath = path.join(__dirname, 'profile_downloads', 'WEEK_48_COMPLETE_REPORT.json');
  const extractedPath = path.join(__dirname, 'profile_downloads', 'WEEK_48_EXTRACTED.json');

  if (fs.existsSync(completeReportPath)) {
    report = JSON.parse(fs.readFileSync(completeReportPath, 'utf-8'));
    console.log(`Week ${report.week} - ${report.date_range.start} to ${report.date_range.end}`);
  } else if (fs.existsSync(extractedPath)) {
    // Build minimal report structure from extracted data
    const profiles = JSON.parse(fs.readFileSync(extractedPath, 'utf-8'));
    report = {
      week: 48,
      year: 2024,
      date_range: { start: '2024-11-25', end: '2024-12-01' },
      extraction_date: new Date().toISOString().split('T')[0],
      profiles: profiles
    };
    console.log(`Week 48 - 2024-11-25 to 2024-12-01 (using EXTRACTED data)`);
    console.log('⚠️  Follower data not available - will use placeholder values');
  } else {
    console.error('❌ No Week 48 data found!');
    console.error('   Expected: WEEK_48_COMPLETE_REPORT.json or WEEK_48_EXTRACTED.json');
    process.exit(1);
  }

  console.log(`Total profiles: ${report.profiles.length}\n`);

  // Prepare data for linkedin_data table
  const linkedinDataRecords = [];

  for (const profile of report.profiles) {
    const managerId = nameToManagerId[profile.name];

    if (!managerId) {
      console.warn(`⚠️  No manager_id mapping for ${profile.name}, skipping...`);
      continue;
    }

    // Create post topic description
    const postCount = profile.week48_posts;
    let postTopic = '';
    if (postCount === 0) {
      postTopic = 'No posts this week';
    } else if (postCount === 1) {
      postTopic = '1 post this week';
    } else {
      postTopic = `${postCount} posts this week`;
    }

    // Add reshare info if available
    if (profile.reshares_excluded && profile.reshares_excluded > 0) {
      postTopic += ` (${profile.reshares_excluded} reshares excluded)`;
    }

    linkedinDataRecords.push({
      manager_id: managerId,
      week: `KW ${report.week}`,
      followers: profile.followers || 0, // Use 0 as placeholder if not available
      post_topic: postTopic,
      post_link: profile.profile_url,
      likes: profile.likes,
      comments: profile.comments,
      shares: profile.shares,
      post_type: postCount > 1 ? 'Mixed' : (postCount === 1 ? 'Post' : 'None'),
      complete_post: `${profile.name} posted ${postCount} time${postCount !== 1 ? 's' : ''} in Week ${report.week} with ${profile.total_engagement} total engagement`,
      ctr: 0
    });
  }

  console.log(`📤 Uploading ${linkedinDataRecords.length} records to linkedin_data table...\n`);

  // Upload each record
  let successCount = 0;
  let errorCount = 0;

  for (const record of linkedinDataRecords) {
    try {
      // Check if record already exists
      const { data: existing } = await supabase
        .from('linkedin_data')
        .select('id')
        .eq('manager_id', record.manager_id)
        .eq('week', record.week)
        .maybeSingle();

      if (existing) {
        // Update existing record
        const { error } = await supabase
          .from('linkedin_data')
          .update(record)
          .eq('id', existing.id);

        if (error) {
          console.error(`❌ Error updating ${record.manager_id}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Updated ${record.manager_id} (KW ${report.week})`);
          successCount++;
        }
      } else {
        // Insert new record
        const { error } = await supabase
          .from('linkedin_data')
          .insert([record]);

        if (error) {
          console.error(`❌ Error inserting ${record.manager_id}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Inserted ${record.manager_id} (KW ${report.week})`);
          successCount++;
        }
      }
    } catch (err) {
      console.error(`❌ Exception for ${record.manager_id}:`, err.message);
      errorCount++;
    }
  }

  // Also update the managers table with latest follower counts (if available)
  if (report.profiles[0].followers) {
    console.log('\n📊 Updating follower counts in managers table...\n');

    let followerUpdateCount = 0;
    for (const profile of report.profiles) {
      const managerId = nameToManagerId[profile.name];
      if (!managerId || !profile.followers) continue;

      try {
        const { error } = await supabase
          .from('managers')
          .update({ followers: profile.followers })
          .eq('id', managerId);

        if (error) {
          console.error(`❌ Error updating followers for ${managerId}:`, error.message);
        } else {
          console.log(`✅ Updated ${profile.name}: ${profile.followers} followers`);
          followerUpdateCount++;
        }
      } catch (err) {
        console.error(`❌ Exception updating followers for ${managerId}:`, err.message);
      }
    }

    console.log(`\n📊 Upload Summary:`);
    console.log(`✅ LinkedIn data records: ${successCount}`);
    console.log(`✅ Follower count updates: ${followerUpdateCount}`);
    console.log(`❌ Errors: ${errorCount}`);
  } else {
    console.log(`\n📊 Upload Summary:`);
    console.log(`✅ LinkedIn data records: ${successCount}`);
    console.log(`❌ Errors: ${errorCount}`);
    console.log(`⚠️  Follower counts not updated (data not available)`);
  }

  console.log(`\n🎉 Week 48 data upload to dashboard complete!`);
  console.log(`\n🌐 Dashboard: https://dbilpd.netlify.app`);
  console.log(`   (Refresh the page to see Week 48 data)\n`);
}

uploadWeek48ToDashboard().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
