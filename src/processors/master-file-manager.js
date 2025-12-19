/**
 * Master File Manager
 * Handles automated updates to the SocialMedia.xlsx master file
 * Extracts metrics from individual profile exports and maintains historical tracking
 */

const XLSX = require('xlsx');
const fs = require('fs').promises;
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

class MasterFileManager {
  constructor(config) {
    this.masterFilePath = config.masterFilePath || process.env.MASTER_FILE_PATH;
    this.backupPath = config.backupPath || process.env.MASTER_FILE_BACKUP_PATH || path.join(__dirname, '../../master_backups');
    
    // Initialize Supabase client
    this.supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY
    );
    
    this.masterData = null;
  }

  /**
   * Read the current master file
   */
  async readMasterFile() {
    try {
      console.log(`📖 Reading master file from: ${this.masterFilePath}`);
      
      const fileBuffer = await fs.readFile(this.masterFilePath);
      const workbook = XLSX.read(fileBuffer, { cellDates: true });
      
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      this.masterData = XLSX.utils.sheet_to_json(worksheet);
      
      console.log(`✅ Loaded ${this.masterData.length} records from master file`);
      return this.masterData;
    } catch (error) {
      console.error('❌ Error reading master file:', error.message);
      
      // If file doesn't exist, initialize empty structure
      if (error.code === 'ENOENT') {
        console.log('📝 Initializing new master file structure...');
        this.masterData = [];
        return this.masterData;
      }
      throw error;
    }
  }

  /**
   * Extract metrics from individual profile CSV data
   */
  extractProfileMetrics(csvData, profileInfo) {
    try {
      console.log(`📊 Extracting metrics for: ${profileInfo.fullName}`);
      
      // Calculate aggregated metrics
      const totalLikes = csvData.reduce((sum, post) => sum + (post.likes || 0), 0);
      const totalComments = csvData.reduce((sum, post) => sum + (post.comments || 0), 0);
      const totalShares = csvData.reduce((sum, post) => sum + (post.shares || 0), 0);
      const postsCount = csvData.length;
      
      // Calculate engagement metrics
      const totalEngagement = totalLikes + totalComments + totalShares;
      const avgEngagement = postsCount > 0 ? (totalEngagement / postsCount).toFixed(2) : 0;
      
      // Extract unique profile data from first post
      const firstPost = csvData[0] || {};
      
      const metrics = {
        profileName: profileInfo.fullName || firstPost.fullName || 'Unknown',
        profileUrl: profileInfo.profileUrl || firstPost.profileUrl || '',
        updateDate: new Date().toISOString(),
        postsCount: postsCount,
        totalLikes: totalLikes,
        totalComments: totalComments,
        totalShares: totalShares,
        totalEngagement: totalEngagement,
        avgEngagement: parseFloat(avgEngagement),
        // These will be calculated when comparing with previous data
        followerGrowth: 0,
        postGrowth: 0
      };
      
      console.log(`✅ Extracted metrics:`, {
        posts: metrics.postsCount,
        engagement: metrics.totalEngagement,
        avg: metrics.avgEngagement
      });
      
      return metrics;
    } catch (error) {
      console.error('❌ Error extracting metrics:', error.message);
      throw error;
    }
  }

  /**
   * Calculate growth metrics by comparing with previous data
   */
  calculateGrowthMetrics(newMetrics, previousMetrics) {
    if (!previousMetrics) {
      return {
        ...newMetrics,
        followerGrowth: 0,
        postGrowth: 0,
        isFirstEntry: true
      };
    }

    const postGrowth = newMetrics.postsCount - (previousMetrics.postsCount || 0);
    
    return {
      ...newMetrics,
      postGrowth: postGrowth,
      followerGrowth: 0, // Will be updated when we have follower data
      previousPostsCount: previousMetrics.postsCount,
      previousEngagement: previousMetrics.totalEngagement
    };
  }

  /**
   * Update master record with new metrics
   */
  async updateMasterRecord(newMetrics) {
    try {
      console.log(`🔄 Updating master record for: ${newMetrics.profileName}`);
      
      // Ensure master data is loaded
      if (!this.masterData) {
        await this.readMasterFile();
      }

      // Find existing record for this profile
      const existingIndex = this.masterData.findIndex(
        record => record.profileName === newMetrics.profileName ||
                  record.profileUrl === newMetrics.profileUrl
      );

      let previousMetrics = null;
      if (existingIndex !== -1) {
        previousMetrics = this.masterData[existingIndex];
        console.log(`📝 Found existing record, updating...`);
      } else {
        console.log(`➕ Creating new record...`);
      }

      // Calculate growth metrics
      const updatedMetrics = this.calculateGrowthMetrics(newMetrics, previousMetrics);

      // Update or add record
      if (existingIndex !== -1) {
        this.masterData[existingIndex] = {
          ...this.masterData[existingIndex],
          ...updatedMetrics,
          lastUpdated: new Date().toISOString()
        };
      } else {
        this.masterData.push({
          ...updatedMetrics,
          createdAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString()
        });
      }

      console.log(`✅ Master record updated successfully`);
      return updatedMetrics;
    } catch (error) {
      console.error('❌ Error updating master record:', error.message);
      throw error;
    }
  }

  /**
   * Create backup of current master file
   */
  async backupMasterFile() {
    try {
      console.log('💾 Creating backup of master file...');
      
      // Ensure backup directory exists
      await fs.mkdir(this.backupPath, { recursive: true });

      // Create backup filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `SocialMedia_backup_${timestamp}.xlsx`;
      const backupFilePath = path.join(this.backupPath, backupFileName);

      // Copy file
      await fs.copyFile(this.masterFilePath, backupFilePath);
      
      console.log(`✅ Backup created: ${backupFileName}`);
      return backupFilePath;
    } catch (error) {
      console.error('❌ Error creating backup:', error.message);
      throw error;
    }
  }

  /**
   * Save updated master file
   */
  async saveMasterFile() {
    try {
      console.log('💾 Saving master file...');
      
      // Create backup before saving
      if (await this.fileExists(this.masterFilePath)) {
        await this.backupMasterFile();
      }

      // Convert data to worksheet
      const worksheet = XLSX.utils.json_to_sheet(this.masterData);
      
      // Create workbook
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Profile Metrics');

      // Ensure directory exists
      const dir = path.dirname(this.masterFilePath);
      await fs.mkdir(dir, { recursive: true });

      // Write file
      XLSX.writeFile(workbook, this.masterFilePath);
      
      console.log(`✅ Master file saved: ${this.masterFilePath}`);
      console.log(`📊 Total records: ${this.masterData.length}`);
      
      return this.masterFilePath;
    } catch (error) {
      console.error('❌ Error saving master file:', error.message);
      throw error;
    }
  }

  /**
   * Sync master data to Supabase
   */
  async syncToSupabase() {
    try {
      console.log('☁️  Syncing to Supabase...');
      
      if (!this.masterData || this.masterData.length === 0) {
        console.log('⚠️  No data to sync');
        return;
      }

      // Prepare data for Supabase (snake_case columns)
      const supabaseData = this.masterData.map(record => ({
        profile_name: record.profileName,
        profile_url: record.profileUrl,
        update_date: record.updateDate,
        posts_count: record.postsCount || 0,
        total_likes: record.totalLikes || 0,
        total_comments: record.totalComments || 0,
        total_shares: record.totalShares || 0,
        total_engagement: record.totalEngagement || 0,
        avg_engagement: record.avgEngagement || 0,
        post_growth: record.postGrowth || 0,
        follower_growth: record.followerGrowth || 0,
        last_updated: record.lastUpdated || new Date().toISOString()
      }));

      // Upsert records (insert or update if exists)
      const { data, error } = await this.supabase
        .from('profile_master')
        .upsert(supabaseData, { 
          onConflict: 'profile_name',
          ignoreDuplicates: false 
        });

      if (error) {
        console.error('❌ Supabase sync error:', error.message);
        throw error;
      }

      console.log(`✅ Synced ${supabaseData.length} records to Supabase`);
      return data;
    } catch (error) {
      console.error('❌ Error syncing to Supabase:', error.message);
      // Don't throw - allow process to continue even if sync fails
      return null;
    }
  }

  /**
   * Process a profile export and update master file
   */
  async processProfileExport(csvData, profileInfo) {
    try {
      console.log('\n🚀 Processing profile export for master file update...');
      console.log(`👤 Profile: ${profileInfo.fullName}`);
      
      // Read current master file
      await this.readMasterFile();
      
      // Extract metrics from CSV
      const metrics = this.extractProfileMetrics(csvData, profileInfo);
      
      // Update master record
      await this.updateMasterRecord(metrics);
      
      // Save master file
      await this.saveMasterFile();
      
      // Sync to Supabase
      await this.syncToSupabase();
      
      console.log('✅ Master file update completed successfully\n');
      
      return {
        success: true,
        metrics: metrics,
        masterFilePath: this.masterFilePath
      };
    } catch (error) {
      console.error('❌ Error processing profile export:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get summary of all profiles
   */
  async getProfileSummary() {
    try {
      await this.readMasterFile();
      
      const summary = {
        totalProfiles: this.masterData.length,
        totalPosts: this.masterData.reduce((sum, p) => sum + (p.postsCount || 0), 0),
        totalEngagement: this.masterData.reduce((sum, p) => sum + (p.totalEngagement || 0), 0),
        profiles: this.masterData.map(p => ({
          name: p.profileName,
          posts: p.postsCount,
          engagement: p.totalEngagement,
          lastUpdated: p.lastUpdated
        }))
      };
      
      return summary;
    } catch (error) {
      console.error('❌ Error getting profile summary:', error.message);
      throw error;
    }
  }

  /**
   * Helper: Check if file exists
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = MasterFileManager;
