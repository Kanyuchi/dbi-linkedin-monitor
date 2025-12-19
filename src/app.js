const chokidar = require('chokidar');
const path = require('path');
const fs = require('fs');
const chalk = require('chalk');
const cron = require('node-cron');
const moment = require('moment');

const FileProcessor = require('./processors/file-processor');
const SupabaseClient = require('./database/supabase-client');
const config = require('./config/config');

class LinkedInMonitor {
  constructor() {
    this.fileProcessor = new FileProcessor();
    this.supabaseClient = new SupabaseClient();
    this.watchedFiles = new Set();
    this.processedFiles = new Set();
    this.downloadPath = path.resolve(config.DOWNLOAD_PATH);
    this.isProcessingBatch = false;

    this.ensureDirectories();
  }

  ensureDirectories() {
    const dirs = [
      this.downloadPath,
      path.resolve(config.BACKUP_PATH),
      path.resolve(config.LOGS_PATH)
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(chalk.green(`Created directory: ${dir}`));
      }
    });
  }

  async start() {
    console.log(chalk.blue.bold('\n🚀 LinkedIn Profile Monitor Started'));
    console.log(chalk.gray(`Watching: ${this.downloadPath}`));
    console.log(chalk.gray(`Profiles to monitor: ${config.LINKEDIN_PROFILES.length}`));
    console.log(chalk.gray(`Schedule: Every Monday at 9:00 AM\n`));

    // Setup file watcher
    this.setupFileWatcher();
    
    // Setup weekly schedule
    this.setupWeeklySchedule();
    
    // Check for existing files
    await this.checkExistingFiles();
  }

  setupFileWatcher() {
    const watcher = chokidar.watch(this.downloadPath, {
      ignored: [
        /(^|[\/\\])\../, // ignore dotfiles
        /processed/, // ignore processed subdirectory
        /backup/, // ignore backup subdirectory
        /logs/ // ignore logs subdirectory
      ],
      persistent: true,
      ignoreInitial: false
    });

    watcher
      .on('add', async (filePath) => {
        if (this.isValidLinkedInFile(filePath)) {
          console.log(chalk.green(`📁 New file detected: ${path.basename(filePath)}`));
          await this.checkForCompleteBatch();
        }
      })
      .on('change', async (filePath) => {
        if (this.isValidLinkedInFile(filePath)) {
          console.log(chalk.yellow(`📝 File changed: ${path.basename(filePath)}`));
          await this.checkForCompleteBatch();
        }
      })
      .on('error', error => {
        console.error(chalk.red(`❌ Watcher error: ${error}`));
      });
  }

  setupWeeklySchedule() {
    // Every Monday at 9:00 AM
    cron.schedule('0 9 * * 1', () => {
      this.sendWeeklyReminder();
    });

    console.log(chalk.blue('⏰ Weekly schedule activated for Monday 9:00 AM'));
  }

  sendWeeklyReminder() {
    console.log(chalk.yellow.bold('\n🔔 WEEKLY REMINDER'));
    console.log(chalk.yellow('Time to collect LinkedIn data!'));
    console.log(chalk.gray('Please use your Chrome extension to download data from:'));
    
    config.LINKEDIN_PROFILES.forEach((profile, index) => {
      console.log(chalk.gray(`${index + 1}. ${profile.name} - ${profile.url}`));
    });
    
    console.log(chalk.yellow('\nI\'ll automatically process files as they appear in the download folder.\n'));
  }

  isValidLinkedInFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath).toLowerCase();
    
    // Check file extension against configured extensions
    const supportedExts = config.FILE_FORMATS.supported;
    if (!supportedExts.includes(ext)) {
      return false;
    }

    // Check filename patterns against configured patterns
    const patterns = config.FILE_FORMATS.fileNamePatterns;
    const hasPattern = patterns.some(pattern => {
      if (pattern.includes('*')) {
        // Handle wildcard patterns like LI_POSTS_*
        const regex = new RegExp(pattern.replace(/\*/g, '.*'), 'i');
        return regex.test(fileName);
      } else {
        return fileName.includes(pattern.toLowerCase());
      }
    });
    
    if (!hasPattern) {
      console.log(chalk.yellow(`⚠️  Skipping file (no matching pattern): ${fileName}`));
      return false;
    }

    return true;
  }

  async handleNewFile(filePath) {
    const fileName = path.basename(filePath);

    if (this.processedFiles.has(fileName)) {
      return; // Already processed
    }

    // Wait a bit to ensure file is fully written
    await this.sleep(2000);

    try {
      console.log(chalk.blue(`\n🔄 Processing: ${fileName}`));

      const data = await this.fileProcessor.processFile(filePath);

      if (data && data.posts && data.posts.length > 0) {
        await this.supabaseClient.uploadData(data);

        // Backup the processed file
        await this.backupFile(filePath);

        this.processedFiles.add(fileName);

        console.log(chalk.green(`✅ Successfully processed ${fileName} - ${data.posts.length} posts, ${data.metrics.length} metrics`));

        // Check if we have all files (only during batch processing)
        if (this.isProcessingBatch) {
          await this.checkAllFilesProcessed();
        }
      } else {
        console.log(chalk.yellow(`⚠️  No valid data found in ${fileName}`));
      }

    } catch (error) {
      console.error(chalk.red(`❌ Error processing ${fileName}:`), error.message);
    }
  }

  async checkExistingFiles() {
    const files = fs.readdirSync(this.downloadPath);
    const validFiles = files.filter(file =>
      this.isValidLinkedInFile(path.join(this.downloadPath, file))
    );

    if (validFiles.length > 0) {
      console.log(chalk.blue(`\n📂 Found ${validFiles.length} existing files in download folder`));

      // Check if we have the complete set of files
      if (validFiles.length === config.LINKEDIN_PROFILES.length) {
        console.log(chalk.green(`🎯 Complete set detected! Processing all ${validFiles.length} files...`));
        await this.processBatch(validFiles);
      } else {
        console.log(chalk.yellow(`⏳ Waiting for complete set (${validFiles.length}/${config.LINKEDIN_PROFILES.length} files)`));
        console.log(chalk.gray('Download folder will not be processed until all 11 files are present'));
      }
    } else {
      console.log(chalk.gray('📂 Download folder is empty - ready for new files'));
    }
  }

  async checkAllFilesProcessed() {
    const processedCount = this.processedFiles.size;
    const expectedCount = config.LINKEDIN_PROFILES.length;

    if (processedCount === expectedCount) {
      console.log(chalk.green.bold('\n🎉 ALL FILES PROCESSED!'));
      console.log(chalk.green(`✅ Successfully processed data from all ${expectedCount} profiles`));
      console.log(chalk.blue('📊 Dashboard should now be updated with latest data'));

      // Generate summary report
      await this.generateWeeklySummary();

      // Clear download folder after successful processing
      await this.clearDownloadFolder();

    } else {
      console.log(chalk.yellow(`\n📊 Progress: ${processedCount}/${expectedCount} profiles processed`));
      const remaining = expectedCount - processedCount;
      console.log(chalk.gray(`Still waiting for ${remaining} more files...`));
    }
  }

  async generateWeeklySummary() {
    try {
      const summary = await this.supabaseClient.getWeeklySummary();
      
      console.log(chalk.blue.bold('\n📈 WEEKLY SUMMARY'));
      console.log(chalk.blue('═'.repeat(50)));
      
      summary.forEach(profile => {
        console.log(chalk.white(`${profile.profile_name}:`));
        console.log(chalk.gray(`  Posts: ${profile.total_posts}`));
        console.log(chalk.gray(`  Engagement: ${profile.total_engagement}`));
        console.log(chalk.gray(`  Avg Engagement: ${profile.avg_engagement}`));
      });
      
      console.log(chalk.blue('═'.repeat(50)));
    } catch (error) {
      console.error(chalk.red('Error generating summary:'), error.message);
    }
  }

  async backupFile(filePath) {
    const fileName = path.basename(filePath);
    const timestamp = moment().format('YYYY-MM-DD_HH-mm-ss');
    const backupFileName = `${timestamp}_${fileName}`;
    const backupPath = path.join(config.BACKUP_PATH, backupFileName);

    try {
      fs.copyFileSync(filePath, backupPath);
      console.log(chalk.gray(`💾 Backed up to: ${backupFileName}`));
    } catch (error) {
      console.error(chalk.red('Backup failed:'), error.message);
    }
  }

  async checkForCompleteBatch() {
    // Prevent multiple batch processing
    if (this.isProcessingBatch) {
      return;
    }

    // Wait a moment for file system operations to complete
    await this.sleep(1000);

    const files = fs.readdirSync(this.downloadPath);
    const validFiles = files.filter(file =>
      this.isValidLinkedInFile(path.join(this.downloadPath, file))
    );

    console.log(chalk.blue(`📊 Current files in download folder: ${validFiles.length}/${config.LINKEDIN_PROFILES.length}`));

    if (validFiles.length === config.LINKEDIN_PROFILES.length && !this.isProcessingBatch) {
      console.log(chalk.green.bold('\n🎯 COMPLETE BATCH DETECTED!'));
      console.log(chalk.green(`All ${validFiles.length} profile files are ready for processing`));

      // Set processing flag
      this.isProcessingBatch = true;

      // Reset processed files tracker
      this.processedFiles.clear();

      // Process the complete batch
      await this.processBatch(validFiles);
    }
  }

  async processBatch(validFiles) {
    console.log(chalk.blue('\n🔄 Starting batch processing...'));

    for (const file of validFiles) {
      const filePath = path.join(this.downloadPath, file);
      await this.handleNewFile(filePath);
    }
  }

  async clearDownloadFolder() {
    console.log(chalk.blue('\n🧹 Clearing download folder...'));

    try {
      const files = fs.readdirSync(this.downloadPath);
      const validFiles = files.filter(file =>
        this.isValidLinkedInFile(path.join(this.downloadPath, file))
      );

      for (const file of validFiles) {
        const filePath = path.join(this.downloadPath, file);
        fs.unlinkSync(filePath);
        console.log(chalk.gray(`🗑️  Removed: ${file}`));
      }

      console.log(chalk.green(`✅ Download folder cleared - removed ${validFiles.length} processed files`));
      console.log(chalk.blue('📂 Folder is now ready for the next batch of downloads'));

      // Reset the processed files tracker and batch processing flag
      this.processedFiles.clear();
      this.isProcessingBatch = false;

    } catch (error) {
      console.error(chalk.red('❌ Error clearing download folder:'), error.message);
      this.isProcessingBatch = false;
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Start the application
if (require.main === module) {
  const monitor = new LinkedInMonitor();
  
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n👋 LinkedIn Monitor stopped'));
    process.exit(0);
  });

  monitor.start().catch(error => {
    console.error(chalk.red('Fatal error:'), error);
    process.exit(1);
  });
}

module.exports = LinkedInMonitor;