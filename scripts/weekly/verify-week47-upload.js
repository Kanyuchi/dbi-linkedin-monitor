const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

(async () => {
  console.log('🔍 Checking Supabase for Week 47 data...\n');

  // Check for Week 47 records
  const { data, error } = await supabase
    .from('linkedin_metrics')
    .select('*')
    .eq('date', '2024-11-24')
    .order('profile_name');

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  if (!data || data.length === 0) {
    console.log('❌ No Week 47 data found in database!');
    return;
  }

  console.log(`✅ Found ${data.length} records for Week 47 (2024-11-24):\n`);

  data.forEach(record => {
    console.log(`  - ${record.profile_name}: ${record.total_posts} posts, ${record.total_engagement} engagement, ${record.follower_count} followers`);
  });

  console.log(`\nTotal engagement: ${data.reduce((sum, r) => sum + r.total_engagement, 0)}`);
  console.log(`Total followers: ${data.reduce((sum, r) => sum + r.follower_count, 0)}`);
})();
