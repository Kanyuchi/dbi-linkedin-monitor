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

async function uploadWeek47Data() {
  console.log('📊 Loading Week 47 data...\n');

  // Load the complete report
  const reportPath = path.join(__dirname, 'profile_downloads', 'WEEK_47_COMPLETE_REPORT.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));

  console.log(`Week ${report.week} - ${report.date_range.start} to ${report.date_range.end}`);
  console.log(`Total profiles: ${report.profiles.length}\n`);

  // Prepare metrics data for database
  const metricsData = report.profiles.map(profile => ({
    profile_id: profile.urn,
    profile_name: profile.name,
    profile_url: profile.profile_url,
    date: report.date_range.end, // Use week end date
    week_start: report.date_range.start,
    total_posts: profile.week47_posts,
    total_likes: profile.likes,
    total_comments: profile.comments,
    total_shares: profile.shares,
    total_engagement: profile.total_engagement,
    follower_count: profile.followers,
    avg_engagement: profile.week47_posts > 0 ? Math.round(profile.total_engagement / profile.week47_posts) : 0,
    avg_likes: profile.week47_posts > 0 ? Math.round(profile.likes / profile.week47_posts) : 0,
    avg_comments: profile.week47_posts > 0 ? Math.round(profile.comments / profile.week47_posts) : 0,
    avg_shares: profile.week47_posts > 0 ? Math.round(profile.shares / profile.week47_posts) : 0,
    extracted_at: new Date().toISOString(),
    source_file: 'WEEK_47_COMPLETE_REPORT.json'
  }));

  console.log('📤 Uploading metrics to Supabase...\n');

  // Upload each profile's metrics
  let successCount = 0;
  let errorCount = 0;

  for (const metric of metricsData) {
    try {
      // Check if record already exists
      const { data: existing } = await supabase
        .from('linkedin_metrics')
        .select('id')
        .eq('profile_id', metric.profile_id)
        .eq('date', metric.date)
        .maybeSingle();

      if (existing) {
        // Update existing record
        const { error } = await supabase
          .from('linkedin_metrics')
          .update(metric)
          .eq('id', existing.id);

        if (error) {
          console.error(`❌ Error updating ${metric.profile_name}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Updated ${metric.profile_name}`);
          successCount++;
        }
      } else {
        // Insert new record
        const { error } = await supabase
          .from('linkedin_metrics')
          .insert([metric]);

        if (error) {
          console.error(`❌ Error inserting ${metric.profile_name}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Inserted ${metric.profile_name}`);
          successCount++;
        }
      }
    } catch (err) {
      console.error(`❌ Exception for ${metric.profile_name}:`, err.message);
      errorCount++;
    }
  }

  console.log(`\n📊 Upload Summary:`);
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`\n🎉 Week 47 data upload complete!`);
  console.log(`\nDashboard: https://dbilpd.netlify.app`);
}

uploadWeek47Data().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
