const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration. Check .env file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Map profile names to manager_ids (from database structure)
const nameToManagerId = {
  'Rasmus C. Beck': 'rasmus-c-beck',
  'Marc Oliver Hänig': 'marc-oliver-haenig',
  'Niklas Becker': 'niklas-becker',
  'Börje Wichert': 'boerje-wichert',
  'Jan Tiemann': 'jan-tiemann',
  'Dominik Bartz': 'dominik-bartz',
  'Klaus Wulfert': 'klaus-wulfert',
  'Sabine Rottmann': 'sabine-rottmann',
  'Joyce Juppien': 'joyce-juppien',
  'Claudia Beckmann': 'claudia-beckmann',
  'Tatenda Kondo': 'tatenda-kondo'
};

async function uploadWeek47ToDashboard() {
  console.log('📊 Loading Week 47 data for dashboard upload...\n');

  // Load the complete report
  const reportPath = path.join(__dirname, 'profile_downloads', 'WEEK_47_COMPLETE_REPORT.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));

  console.log(`Week ${report.week} - ${report.date_range.start} to ${report.date_range.end}`);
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
    const postCount = profile.week47_posts;
    let postTopic = '';
    if (postCount === 0) {
      postTopic = 'No posts this week';
    } else if (postCount === 1) {
      postTopic = '1 post this week';
    } else {
      postTopic = `${postCount} posts this week`;
    }

    linkedinDataRecords.push({
      manager_id: managerId,
      week: `KW ${report.week}`,
      followers: profile.followers,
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

  // Also update the managers table with latest follower counts
  console.log('\n📊 Updating follower counts in managers table...\n');

  let followerUpdateCount = 0;
  for (const profile of report.profiles) {
    const managerId = nameToManagerId[profile.name];
    if (!managerId) continue;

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
  console.log(`\n🎉 Week 47 data upload to dashboard complete!`);
  console.log(`\n🌐 Dashboard: https://dbilpd.netlify.app`);
  console.log(`   (Refresh the page to see Week 47 data)\n`);
}

uploadWeek47ToDashboard().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
