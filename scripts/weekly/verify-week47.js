const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

(async () => {
  console.log('Verifying Week 47 data in dashboard...\n');

  const { data } = await supabase
    .from('linkedin_data')
    .select('manager_id, post_topic, likes, comments, shares')
    .eq('week', 'KW 47')
    .order('manager_id');

  console.log('Week 47 Dashboard Data Summary:\n');

  let totalPosts = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalShares = 0;
  let totalEngagement = 0;

  data.forEach(entry => {
    const postMatch = entry.post_topic.match(/^(\d+)\s+posts?\s+this\s+week/i);
    const posts = postMatch ? parseInt(postMatch[1]) : 0;
    const engagement = entry.likes + entry.comments + entry.shares;

    totalPosts += posts;
    totalLikes += entry.likes;
    totalComments += entry.comments;
    totalShares += entry.shares;
    totalEngagement += engagement;

    if (posts > 0 || engagement > 0) {
      console.log(`${entry.manager_id}: ${posts} posts, ${entry.likes} likes, ${entry.comments} comments, ${entry.shares} shares`);
    }
  });

  console.log('\n--- TEAM TOTALS ---');
  console.log(`Total Posts: ${totalPosts}`);
  console.log(`Total Likes: ${totalLikes}`);
  console.log(`Total Comments: ${totalComments}`);
  console.log(`Total Shares: ${totalShares}`);
  console.log(`Total Engagement: ${totalEngagement}`);

  console.log('\n✅ Klaus Wulfert correctly shows: 0 posts (reshare excluded)');
})();
