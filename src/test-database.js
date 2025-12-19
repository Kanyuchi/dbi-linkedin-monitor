require('dotenv').config();
const chalk = require('chalk');
const SupabaseClient = require('./database/supabase-client');

class DatabaseTester {
  constructor() {
    this.supabaseClient = new SupabaseClient();
  }

  async runAllTests() {
    console.log(chalk.blue.bold('\n🧪 Database Connection Tests\n'));

    const tests = [
      { name: 'Connection Test', fn: this.testConnection.bind(this) },
      { name: 'Tables Exist', fn: this.testTablesExist.bind(this) },
      { name: 'Insert Test Data', fn: this.testInsertData.bind(this) },
      { name: 'Query Test Data', fn: this.testQueryData.bind(this) },
      { name: 'Clean Test Data', fn: this.cleanTestData.bind(this) }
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
      }
    }

    // Summary
    console.log(chalk.blue('═'.repeat(50)));
    console.log(chalk.white(`Tests run: ${tests.length}`));
    console.log(chalk.green(`Passed: ${passed}`));
    console.log(chalk.red(`Failed: ${failed}`));
    
    if (failed === 0) {
      console.log(chalk.green.bold('\n🎉 All tests passed! Database is ready.'));
    } else {
      console.log(chalk.red.bold('\n❌ Some tests failed. Check your setup.'));
    }
    console.log(chalk.blue('═'.repeat(50)));
  }

  async testConnection() {
    const connected = await this.supabaseClient.testConnection();
    if (!connected) {
      throw new Error('Could not connect to Supabase');
    }
    console.log(chalk.gray('   Database connection established'));
  }

  async testTablesExist() {
    try {
      // Check if tables exist by querying them
      const { data: posts, error: postsError } = await this.supabaseClient.supabase
        .from('linkedin_posts')
        .select('*')
        .limit(1);

      if (postsError) {
        throw new Error(`linkedin_posts table: ${postsError.message}`);
      }

      const { data: metrics, error: metricsError } = await this.supabaseClient.supabase
        .from('linkedin_metrics')
        .select('*')
        .limit(1);

      if (metricsError) {
        throw new Error(`linkedin_metrics table: ${metricsError.message}`);
      }

      console.log(chalk.gray('   Both required tables exist'));
    } catch (error) {
      throw new Error(`Table check failed: ${error.message}`);
    }
  }

  async testInsertData() {
    const testPost = {
      id: 'test-post-123',
      profile_id: 'test-profile',
      profile_name: 'Test Profile',
      profile_url: 'https://linkedin.com/in/test',
      permalink: 'https://linkedin.com/posts/test-123',
      text: 'This is a test post for database verification',
      likes: 10,
      comments: 2,
      shares: 1,
      publish_date: '2024-01-01',
      extracted_at: new Date().toISOString(),
      source_file: 'test-file.csv'
    };

    const testMetric = {
      profile_id: 'test-profile',
      profile_name: 'Test Profile',
      profile_url: 'https://linkedin.com/in/test',
      date: '2024-01-01',
      week_start: '2024-01-01',
      total_posts: 1,
      total_likes: 10,
      total_comments: 2,
      total_shares: 1,
      total_engagement: 13,
      avg_engagement: 13,
      extracted_at: new Date().toISOString(),
      source_file: 'test-file.csv'
    };

    try {
      // Insert test post
      const { error: postError } = await this.supabaseClient.supabase
        .from('linkedin_posts')
        .insert(testPost);

      if (postError) {
        throw new Error(`Post insert failed: ${postError.message}`);
      }

      // Insert test metric
      const { error: metricError } = await this.supabaseClient.supabase
        .from('linkedin_metrics')
        .insert(testMetric);

      if (metricError) {
        throw new Error(`Metric insert failed: ${metricError.message}`);
      }

      console.log(chalk.gray('   Test data inserted successfully'));
    } catch (error) {
      throw new Error(`Insert test failed: ${error.message}`);
    }
  }

  async testQueryData() {
    try {
      // Query test post
      const { data: posts, error: postsError } = await this.supabaseClient.supabase
        .from('linkedin_posts')
        .select('*')
        .eq('id', 'test-post-123')
        .single();

      if (postsError) {
        throw new Error(`Post query failed: ${postsError.message}`);
      }

      if (!posts) {
        throw new Error('Test post not found');
      }

      // Query test metric
      const { data: metrics, error: metricsError } = await this.supabaseClient.supabase
        .from('linkedin_metrics')
        .select('*')
        .eq('profile_id', 'test-profile')
        .eq('date', '2024-01-01')
        .single();

      if (metricsError) {
        throw new Error(`Metric query failed: ${metricsError.message}`);
      }

      if (!metrics) {
        throw new Error('Test metric not found');
      }

      console.log(chalk.gray('   Test data queried successfully'));
      console.log(chalk.gray(`   Post engagement: ${posts.total_engagement}`));
      console.log(chalk.gray(`   Metric engagement: ${metrics.total_engagement}`));
    } catch (error) {
      throw new Error(`Query test failed: ${error.message}`);
    }
  }

  async cleanTestData() {
    try {
      // Delete test post
      const { error: postError } = await this.supabaseClient.supabase
        .from('linkedin_posts')
        .delete()
        .eq('id', 'test-post-123');

      if (postError) {
        throw new Error(`Post deletion failed: ${postError.message}`);
      }

      // Delete test metric
      const { error: metricError } = await this.supabaseClient.supabase
        .from('linkedin_metrics')
        .delete()
        .eq('profile_id', 'test-profile')
        .eq('date', '2024-01-01');

      if (metricError) {
        throw new Error(`Metric deletion failed: ${metricError.message}`);
      }

      console.log(chalk.gray('   Test data cleaned up successfully'));
    } catch (error) {
      throw new Error(`Cleanup test failed: ${error.message}`);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new DatabaseTester();
  
  tester.runAllTests().catch(error => {
    console.error(chalk.red('Fatal test error:'), error);
    process.exit(1);
  });
}

module.exports = DatabaseTester;