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

async function uploadWeek49Data() {
  console.log('📊 Loading Week 49 data...\n');

  // Try to load COMPLETE_REPORT first, fall back to EXTRACTED if not available
  let report;
  const completeReportPath = path.join(__dirname, 'profile_downloads', 'WEEK_49_COMPLETE_REPORT.json');
  const extractedPath = path.join(__dirname, 'profile_downloads', 'WEEK_49_EXTRACTED.json');

  if (fs.existsSync(completeReportPath)) {
    report = JSON.parse(fs.readFileSync(completeReportPath, 'utf-8'));
    console.log(`Week ${report.week} - ${report.date_range.start} to ${report.date_range.end}`);
  } else if (fs.existsSync(extractedPath)) {
    // Build minimal report structure from extracted data
    const profiles = JSON.parse(fs.readFileSync(extractedPath, 'utf-8'));
    report = {
      week: 49,
      year: 2024,
      date_range: { start: '2024-12-02', end: '2024-12-08' },
      extraction_date: new Date().toISOString().split('T')[0],
      profiles: profiles
    };
    console.log(`Week 49 - 2024-12-02 to 2024-12-08 (using EXTRACTED data)`);
  } else {
    console.error('❌ No Week 49 data found!');
    console.error('   Expected: WEEK_49_COMPLETE_REPORT.json or WEEK_49_EXTRACTED.json');
    process.exit(1);
  }

  console.log(`Total profiles: ${report.profiles.length}\n`);

  // Prepare metrics data for database
  const metricsData = report.profiles.map(profile => ({
    profile_id: profile.urn,
    profile_name: profile.name,
    profile_url: profile.profile_url,
    date: report.date_range.end, // Use week end date
    week_start: report.date_range.start,
    total_posts: profile.week49_posts,
    total_likes: profile.likes,
    total_comments: profile.comments,
    total_shares: profile.shares,
    total_engagement: profile.total_engagement,
    follower_count: profile.followers || null, // May not be available yet
    avg_engagement: profile.week49_posts > 0 ? Math.round(profile.total_engagement / profile.week49_posts) : 0,
    avg_likes: profile.week49_posts > 0 ? Math.round(profile.likes / profile.week49_posts) : 0,
    avg_comments: profile.week49_posts > 0 ? Math.round(profile.comments / profile.week49_posts) : 0,
    avg_shares: profile.week49_posts > 0 ? Math.round(profile.shares / profile.week49_posts) : 0,
    extracted_at: new Date().toISOString(),
    source_file: fs.existsSync(completeReportPath) ? 'WEEK_49_COMPLETE_REPORT.json' : 'WEEK_49_EXTRACTED.json'
  }));

  console.log('📤 Uploading metrics to Supabase linkedin_metrics table...\n');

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
  console.log(`\n🎉 Week 49 data upload to linkedin_metrics complete!`);
  console.log(`\nNext step: Run node upload-week49-to-dashboard.js`);
}

uploadWeek49Data().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
