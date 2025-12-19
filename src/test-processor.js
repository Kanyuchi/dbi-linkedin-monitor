const fs = require('fs');
const path = require('path');
const chalk = require('chalk');

const FileProcessor = require('./processors/file-processor');

class ProcessorTester {
  constructor() {
    this.fileProcessor = new FileProcessor();
    this.testDataDir = path.resolve('./test-data');
  }

  async runAllTests() {
    console.log(chalk.blue.bold('\n🧪 File Processor Tests\n'));

    try {
      await this.setupTestData();
      
      const tests = [
        { name: 'CSV Processing', fn: this.testCsvProcessing.bind(this) },
        { name: 'JSON Processing', fn: this.testJsonProcessing.bind(this) },
        { name: 'Data Transformation', fn: this.testDataTransformation.bind(this) },
        { name: 'Profile ID Extraction', fn: this.testProfileIdExtraction.bind(this) },
        { name: 'Engagement Calculation', fn: this.testEngagementCalculation.bind(this) },
        { name: 'Date Parsing', fn: this.testDateParsing.bind(this) }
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

      await this.cleanupTestData();

      // Summary
      console.log(chalk.blue('═'.repeat(50)));
      console.log(chalk.white(`Tests run: ${tests.length}`));
      console.log(chalk.green(`Passed: ${passed}`));
      console.log(chalk.red(`Failed: ${failed}`));
      
      if (failed === 0) {
        console.log(chalk.green.bold('\n🎉 All tests passed! File processor is working.'));
      } else {
        console.log(chalk.red.bold('\n❌ Some tests failed. Check the processor logic.'));
      }
      console.log(chalk.blue('═'.repeat(50)));

    } catch (error) {
      console.error(chalk.red('Test setup failed:'), error.message);
    }
  }

  async setupTestData() {
    console.log(chalk.blue('🔧 Setting up test data...'));
    
    // Create test data directory
    if (!fs.existsSync(this.testDataDir)) {
      fs.mkdirSync(this.testDataDir, { recursive: true });
    }

    // Create test CSV file
    const csvData = `permalink,text,numLines,images,videoUrl,documentUrl,likes,comments,shares,liked,fullName,subtitle,profileUrl,publishDate
https://linkedin.com/posts/test-activity-123,This is a test post for automation,1,,,,15,3,2,false,Test User,CEO at Test Company,https://linkedin.com/in/test-user,2w
https://linkedin.com/posts/test-activity-456,Another test post with great engagement,2,image.jpg,,,45,8,5,true,Test User,CEO at Test Company,https://linkedin.com/in/test-user,1w`;

    fs.writeFileSync(path.join(this.testDataDir, 'test-posts.csv'), csvData);

    // Create test JSON file
    const jsonData = [
      {
        permalink: 'https://linkedin.com/posts/test-activity-789',
        text: 'JSON test post with data',
        likes: 25,
        comments: 4,
        shares: 3,
        fullName: 'Test User JSON',
        profileUrl: 'https://linkedin.com/in/test-user-json',
        publishDate: '3d'
      }
    ];

    fs.writeFileSync(path.join(this.testDataDir, 'test-posts.json'), JSON.stringify(jsonData, null, 2));

    console.log(chalk.gray('   Test data files created'));
  }

  async testCsvProcessing() {
    const testFile = path.join(this.testDataDir, 'test-posts.csv');
    const data = await this.fileProcessor.processFile(testFile);

    if (!data || !data.posts || data.posts.length === 0) {
      throw new Error('No posts processed from CSV');
    }

    if (data.posts.length !== 2) {
      throw new Error(`Expected 2 posts, got ${data.posts.length}`);
    }

    const firstPost = data.posts[0];
    if (!firstPost.text || !firstPost.profile_name || !firstPost.total_engagement) {
      throw new Error('Missing required fields in processed post');
    }

    console.log(chalk.gray(`   Processed ${data.posts.length} posts from CSV`));
    console.log(chalk.gray(`   First post engagement: ${firstPost.total_engagement}`));
  }

  async testJsonProcessing() {
    const testFile = path.join(this.testDataDir, 'test-posts.json');
    const data = await this.fileProcessor.processFile(testFile);

    if (!data || !data.posts || data.posts.length === 0) {
      throw new Error('No posts processed from JSON');
    }

    if (data.posts.length !== 1) {
      throw new Error(`Expected 1 post, got ${data.posts.length}`);
    }

    const post = data.posts[0];
    if (!post.text || !post.profile_name) {
      throw new Error('Missing required fields in JSON processed post');
    }

    console.log(chalk.gray(`   Processed ${data.posts.length} posts from JSON`));
    console.log(chalk.gray(`   Post engagement: ${post.total_engagement}`));
  }

  async testDataTransformation() {
    const testFile = path.join(this.testDataDir, 'test-posts.csv');
    const data = await this.fileProcessor.processFile(testFile);

    // Check posts structure
    const post = data.posts[0];
    const requiredFields = [
      'id', 'profile_id', 'profile_name', 'text', 'likes', 
      'comments', 'shares', 'total_engagement', 'publish_date'
    ];

    for (const field of requiredFields) {
      if (post[field] === undefined) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Check metrics structure
    const metric = data.metrics[0];
    const requiredMetricFields = [
      'profile_id', 'profile_name', 'total_posts', 'total_engagement', 'avg_engagement'
    ];

    for (const field of requiredMetricFields) {
      if (metric[field] === undefined) {
        throw new Error(`Missing required metric field: ${field}`);
      }
    }

    console.log(chalk.gray('   Data transformation validated'));
    console.log(chalk.gray(`   Posts: ${data.posts.length}, Metrics: ${data.metrics.length}`));
  }

  async testProfileIdExtraction() {
    const testCases = [
      {
        url: 'https://linkedin.com/in/test-user-123',
        expected: 'test-user-123'
      },
      {
        url: 'https://linkedin.com/company/test-company',
        expected: 'test-company'
      },
      {
        url: '',
        name: 'Test User Name',
        expected: 'test-user-name'
      }
    ];

    for (const testCase of testCases) {
      const result = this.fileProcessor.extractProfileId(
        testCase.url, 
        testCase.name, 
        'test-file.csv'
      );

      if (!result.includes(testCase.expected.toLowerCase().replace(/[^a-z0-9]/g, '-'))) {
        throw new Error(`Profile ID extraction failed for ${testCase.url || testCase.name}`);
      }
    }

    console.log(chalk.gray('   Profile ID extraction working correctly'));
  }

  async testEngagementCalculation() {
    const testPost = {
      likes: '15',
      comments: '3',
      shares: '2'
    };

    const transformed = this.fileProcessor.transformPost(testPost, 'test-file.csv');
    
    if (transformed.total_engagement !== 20) {
      throw new Error(`Expected engagement 20, got ${transformed.total_engagement}`);
    }

    // Test with string numbers
    const testPost2 = {
      likes: '1.2K',
      comments: '50',
      shares: '25'
    };

    const transformed2 = this.fileProcessor.transformPost(testPost2, 'test-file.csv');
    
    if (transformed2.likes !== 1200) {
      throw new Error(`Expected 1200 likes, got ${transformed2.likes}`);
    }

    console.log(chalk.gray('   Engagement calculation working correctly'));
    console.log(chalk.gray(`   K notation parsed: 1.2K → ${transformed2.likes}`));
  }

  async testDateParsing() {
    const testCases = [
      { input: '2w', description: '2 weeks ago' },
      { input: '3d', description: '3 days ago' },
      { input: '1mo', description: '1 month ago' },
      { input: '2yr', description: '2 years ago' },
      { input: '2024-01-15', description: 'ISO date' }
    ];

    for (const testCase of testCases) {
      const result = this.fileProcessor.parseDate(testCase.input);
      
      if (!result || result.length !== 10) {
        throw new Error(`Date parsing failed for ${testCase.input} (${testCase.description})`);
      }

      // Check it's a valid date format (YYYY-MM-DD)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) {
        throw new Error(`Invalid date format for ${testCase.input}: ${result}`);
      }
    }

    console.log(chalk.gray('   Date parsing working correctly'));
    console.log(chalk.gray('   Relative dates (2w, 3d, etc.) converted to YYYY-MM-DD'));
  }

  async cleanupTestData() {
    try {
      if (fs.existsSync(this.testDataDir)) {
        fs.rmSync(this.testDataDir, { recursive: true });
        console.log(chalk.gray('\n🧹 Test data cleaned up'));
      }
    } catch (error) {
      console.log(chalk.yellow('\n⚠️  Could not clean up test data:', error.message));
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new ProcessorTester();
  
  tester.runAllTests().catch(error => {
    console.error(chalk.red('Fatal test error:'), error);
    process.exit(1);
  });
}

module.exports = ProcessorTester;