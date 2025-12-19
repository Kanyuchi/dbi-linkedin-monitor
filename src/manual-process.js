require('dotenv').config();
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');

const FileProcessor = require('./processors/file-processor');
const SupabaseClient = require('./database/supabase-client');
const config = require('./config/config');

class ManualProcessor {
  constructor() {
    this.fileProcessor = new FileProcessor();
    this.supabaseClient = new SupabaseClient();
    this.downloadPath = path.resolve(config.DOWNLOAD_PATH);
    this.processedCount = 0;
    this.errorCount = 0;
  }

  async run() {
    console.log(chalk.blue.bold('\n📁 Manual File Processing\n'));
    
    try {
      await this.validateSetup();
      const files = await this.findValidFiles();
      
      if (files.length === 0) {
        console.log(chalk.yellow('⚠️  No valid files found to process.'));
        console.log(chalk.gray('Please ensure your Chrome extension files are in:'));
        console.log(chalk.gray(`   ${this.downloadPath}\n`));
        return;
      }

      console.log(chalk.green(`📂 Found ${files.length} files to process:\n`));
      files.forEach((file, index) => {
        console.log(chalk.gray(`   ${index + 1}. ${file}`));
      });
      console.log('');

      await this.processFiles(files);
      await this.showSummary();

    } catch (error) {
      console.error(chalk.red('❌ Manual processing failed:'), error.message);
      process.exit(1);
    }
  }

  async validateSetup() {
    console.log(chalk.blue('🔍 Validating setup...'));
    
    // Check download directory
    if (!fs.existsSync(this.downloadPath)) {
      throw new Error(`Download directory not found: ${this.downloadPath}`);
    }

    // Test database connection
    const connected = await this.supabaseClient.testConnection();
    if (!connected) {
      throw new Error('Database connection failed');
    }

    console.log(chalk.green('✅ Setup validation passed\n'));
  }

  async findValidFiles() {
    const allFiles = fs.readdirSync(this.downloadPath);
    
    return allFiles.filter(file => {
      const ext = path.extname(file).toLowerCase();
      const fileName = file.toLowerCase();
      
      // Check file extension
      if (!['.csv', '.json', '.xlsx', '.xls'].includes(ext)) {
        return false;
      }

      // Check filename patterns
      const patterns = ['linkedin', 'li_posts', 'posts'];
      const hasPattern = patterns.some(pattern => fileName.includes(pattern));
      
      if (!hasPattern) {
        console.log(chalk.yellow(`⚠️  Skipping file (no LinkedIn pattern): ${file}`));
        return false;
      }

      return true;
    });
  }

  async processFiles(files) {
    console.log(chalk.blue('🔄 Processing files...\n'));

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const filePath = path.join(this.downloadPath, file);
      
      console.log(chalk.blue(`📄 Processing ${i + 1}/${files.length}: ${file}`));
      
      try {
        // Get file stats
        const stats = fs.statSync(filePath);
        console.log(chalk.gray(`   Size: ${this.formatFileSize(stats.size)}`));
        console.log(chalk.gray(`   Modified: ${stats.mtime.toLocaleString()}`));

        // Process the file
        const data = await this.fileProcessor.processFile(filePath);
        
        if (data && (data.posts?.length > 0 || data.metrics?.length > 0)) {
          // Upload to database
          const results = await this.supabaseClient.uploadData(data);

          console.log(chalk.green(`   ✅ Uploaded:`));
          console.log(chalk.gray(`      Posts: ${results.posts.inserted} inserted, ${results.posts.errors} errors`));
          console.log(chalk.gray(`      Metrics: ${results.metrics.inserted} inserted, ${results.metrics.updated} updated`));

          // Track follower count if available
          if (data.metrics && data.metrics.length > 0) {
            for (const metric of data.metrics) {
              if (metric.followers > 0) {
                await this.supabaseClient.trackFollowerCount({
                  profile_id: metric.profile_id,
                  profile_name: metric.profile_name,
                  profile_url: metric.profile_url,
                  follower_count: metric.followers,
                  extracted_at: metric.extracted_at
                });
              }
            }
          }

          // Backup and move the file
          await this.backupAndMoveFile(filePath);

          this.processedCount++;
        } else {
          console.log(chalk.yellow(`   ⚠️  No valid data found in file`));
        }

      } catch (error) {
        console.error(chalk.red(`   ❌ Error processing ${file}:`), error.message);
        this.errorCount++;
      }

      console.log(''); // Empty line between files
    }
  }

  async backupAndMoveFile(filePath) {
    try {
      const fileName = path.basename(filePath);
      const backupDir = path.resolve(config.BACKUP_PATH);

      // Ensure backup directory exists
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `${timestamp}_${fileName}`;
      const backupPath = path.join(backupDir, backupFileName);

      // Copy to backup
      fs.copyFileSync(filePath, backupPath);
      console.log(chalk.gray(`   💾 Backed up to: ${backupFileName}`));

      // Move original file to processed folder
      fs.unlinkSync(filePath);
      console.log(chalk.gray(`   📁 Moved file to processed folder`));

    } catch (error) {
      console.log(chalk.yellow(`   ⚠️  Backup/move failed: ${error.message}`));
    }
  }

  async showSummary() {
    console.log(chalk.blue.bold('📊 Processing Summary\n'));
    console.log(chalk.blue('═'.repeat(50)));
    
    console.log(chalk.white(`Files processed: ${this.processedCount}`));
    console.log(chalk.white(`Errors encountered: ${this.errorCount}`));
    
    if (this.processedCount > 0) {
      console.log(chalk.green('\n✅ Processing completed successfully!'));
      console.log(chalk.gray('Your dashboard should now show the latest data.'));
      
      // Show latest metrics from database
      try {
        const summary = await this.supabaseClient.getWeeklySummary();
        if (summary.length > 0) {
          console.log(chalk.blue('\n📈 Latest Metrics:'));
          summary.slice(0, 5).forEach(profile => {
            console.log(chalk.gray(`   ${profile.profile_name}: ${profile.total_engagement} engagement`));
          });
        }
      } catch (error) {
        console.log(chalk.yellow('\n⚠️  Could not fetch latest metrics'));
      }
      
    } else {
      console.log(chalk.yellow('\n⚠️  No files were processed successfully.'));
      console.log(chalk.gray('Please check file formats and try again.'));
    }

    if (this.errorCount > 0) {
      console.log(chalk.red(`\n❌ ${this.errorCount} files had errors.`));
      console.log(chalk.gray('Check the error messages above for details.'));
    }

    console.log(chalk.blue('═'.repeat(50)));
    console.log('');
  }

  formatFileSize(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }
}

// Run manual processing if this file is executed directly
if (require.main === module) {
  const processor = new ManualProcessor();
  
  processor.run().catch(error => {
    console.error(chalk.red('Fatal error:'), error);
    process.exit(1);
  });
}

module.exports = ManualProcessor;