/**
 * Enhanced Master File Manager
 * Optimized for post-level data with weekly tracking
 */

const XLSX = require('xlsx');
const fs = require('fs').promises;
const path = require('path');

class EnhancedMasterManager {
  constructor(config = {}) {
    this.masterFilePath = config.masterFilePath ||
      process.env.MASTER_FILE_PATH ||
      path.join(__dirname, '../../SocialMedia.xlsx');

    this.backupPath = config.backupPath ||
      process.env.MASTER_FILE_BACKUP_PATH ||
      path.join(__dirname, '../../master_backups');

    this.data = null;
  }

  /**
   * Read and parse the master Excel file
   */
  async loadMasterFile() {
    try {
      console.log(`📖 Loading master file: ${this.masterFilePath}`);

      const workbook = XLSX.readFile(this.masterFilePath);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];

      this.data = XLSX.utils.sheet_to_json(worksheet);

      console.log(`✅ Loaded ${this.data.length} posts from master file`);
      return this.data;
    } catch (error) {
      console.error('❌ Error loading master file:', error.message);
      throw error;
    }
  }

  /**
   * Get aggregated stats by manager
   */
  getManagerStats() {
    if (!this.data) {
      throw new Error('Master file not loaded. Call loadMasterFile() first.');
    }

    const stats = {};

    this.data.forEach(post => {
      if (!stats[post.manager_id]) {
        stats[post.manager_id] = {
          manager_id: post.manager_id,
          posts: 0,
          total_likes: 0,
          total_comments: 0,
          total_shares: 0,
          total_engagement: 0,
          follower_counts: [],
          weeks_active: new Set(),
          post_types: {},
          recent_posts: []
        };
      }

      const manager = stats[post.manager_id];
      manager.posts++;
      manager.total_likes += post.likes || 0;
      manager.total_comments += post.comments || 0;
      manager.total_shares += post.shares || 0;
      manager.total_engagement += (post.likes || 0) + (post.comments || 0) + (post.shares || 0);

      if (post.followers) {
        manager.follower_counts.push(post.followers);
      }

      if (post.week) {
        manager.weeks_active.add(post.week);
      }

      if (post.post_type) {
        manager.post_types[post.post_type] = (manager.post_types[post.post_type] || 0) + 1;
      }

      // Keep track of recent posts (with engagement data)
      manager.recent_posts.push({
        week: post.week,
        engagement: (post.likes || 0) + (post.comments || 0) + (post.shares || 0),
        likes: post.likes || 0,
        comments: post.comments || 0,
        shares: post.shares || 0,
        post_topic: post.post_topic
      });
    });

    // Calculate derived metrics
    Object.values(stats).forEach(manager => {
      // Convert Set to count
      manager.weeks_active = manager.weeks_active.size;

      // Calculate averages
      manager.avg_followers = manager.follower_counts.length > 0 ?
        Math.round(manager.follower_counts.reduce((a, b) => a + b, 0) / manager.follower_counts.length) : 0;

      manager.avg_engagement_per_post = manager.posts > 0 ?
        Math.round((manager.total_engagement / manager.posts) * 100) / 100 : 0;

      manager.posts_per_week = manager.weeks_active > 0 ?
        Math.round((manager.posts / manager.weeks_active) * 100) / 100 : 0;

      // Sort recent posts by engagement (keep top 5)
      manager.recent_posts.sort((a, b) => b.engagement - a.engagement);
      manager.recent_posts = manager.recent_posts.slice(0, 5);

      // Clean up temporary arrays
      delete manager.follower_counts;
    });

    return stats;
  }

  /**
   * Get weekly performance overview
   */
  getWeeklyOverview() {
    if (!this.data) {
      throw new Error('Master file not loaded');
    }

    const weeklyStats = {};

    this.data.forEach(post => {
      if (!post.week) return;

      if (!weeklyStats[post.week]) {
        weeklyStats[post.week] = {
          week: post.week,
          posts: 0,
          total_engagement: 0,
          total_likes: 0,
          total_comments: 0,
          total_shares: 0,
          active_managers: new Set(),
          top_post: null
        };
      }

      const week = weeklyStats[post.week];
      week.posts++;

      const engagement = (post.likes || 0) + (post.comments || 0) + (post.shares || 0);
      week.total_engagement += engagement;
      week.total_likes += post.likes || 0;
      week.total_comments += post.comments || 0;
      week.total_shares += post.shares || 0;

      week.active_managers.add(post.manager_id);

      // Track top post of the week
      if (!week.top_post || engagement > week.top_post.engagement) {
        week.top_post = {
          manager_id: post.manager_id,
          engagement: engagement,
          post_topic: post.post_topic,
          likes: post.likes || 0,
          comments: post.comments || 0,
          shares: post.shares || 0
        };
      }
    });

    // Convert Set to count
    Object.values(weeklyStats).forEach(week => {
      week.active_managers = week.active_managers.size;
      week.avg_engagement_per_post = week.posts > 0 ?
        Math.round((week.total_engagement / week.posts) * 100) / 100 : 0;
    });

    return weeklyStats;
  }

  /**
   * Add new posts to master file
   */
  async addNewPosts(newPosts) {
    try {
      console.log(`➕ Adding ${newPosts.length} new posts to master file...`);

      if (!this.data) {
        await this.loadMasterFile();
      }

      // Create backup
      await this.createBackup();

      // Find the highest existing ID
      const maxId = this.data.length > 0 ?
        Math.max(...this.data.map(post => post.id || 0)) : 0;

      // Add new posts with incremented IDs
      newPosts.forEach((post, index) => {
        this.data.push({
          id: maxId + index + 1,
          ...post,
          // Add timestamp if not present
          added_date: new Date().toISOString()
        });
      });

      // Save updated file
      await this.saveMasterFile();

      console.log(`✅ Added ${newPosts.length} posts. Total: ${this.data.length}`);
      return true;
    } catch (error) {
      console.error('❌ Error adding new posts:', error.message);
      throw error;
    }
  }

  /**
   * Save master file back to Excel
   */
  async saveMasterFile() {
    try {
      console.log('💾 Saving master file...');

      const worksheet = XLSX.utils.json_to_sheet(this.data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Social Media');

      // Ensure directory exists
      const dir = path.dirname(this.masterFilePath);
      await fs.mkdir(dir, { recursive: true });

      XLSX.writeFile(workbook, this.masterFilePath);
      console.log(`✅ Master file saved: ${this.masterFilePath}`);
    } catch (error) {
      console.error('❌ Error saving master file:', error.message);
      throw error;
    }
  }

  /**
   * Create backup of master file
   */
  async createBackup() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `SocialMedia_backup_${timestamp}.xlsx`;
      const backupFilePath = path.join(this.backupPath, backupFileName);

      await fs.mkdir(this.backupPath, { recursive: true });
      await fs.copyFile(this.masterFilePath, backupFilePath);

      console.log(`💾 Backup created: ${backupFileName}`);
      return backupFilePath;
    } catch (error) {
      console.error('❌ Error creating backup:', error.message);
      throw error;
    }
  }

  /**
   * Generate dashboard summary
   */
  getDashboardSummary() {
    const managerStats = this.getManagerStats();
    const weeklyStats = this.getWeeklyOverview();

    // Overall totals
    const totalPosts = Object.values(managerStats).reduce((sum, m) => sum + m.posts, 0);
    const totalEngagement = Object.values(managerStats).reduce((sum, m) => sum + m.total_engagement, 0);

    // Top performers
    const topByEngagement = Object.values(managerStats)
      .sort((a, b) => b.total_engagement - a.total_engagement)
      .slice(0, 5);

    const topByAvgEngagement = Object.values(managerStats)
      .sort((a, b) => b.avg_engagement_per_post - a.avg_engagement_per_post)
      .slice(0, 5);

    // Recent weeks
    const recentWeeks = Object.values(weeklyStats)
      .sort((a, b) => b.week.localeCompare(a.week))
      .slice(0, 8);

    return {
      overview: {
        total_posts: totalPosts,
        total_engagement: totalEngagement,
        active_managers: Object.keys(managerStats).length,
        avg_engagement_per_post: totalPosts > 0 ? Math.round((totalEngagement / totalPosts) * 100) / 100 : 0
      },
      top_performers: {
        by_total_engagement: topByEngagement,
        by_avg_engagement: topByAvgEngagement
      },
      recent_activity: recentWeeks,
      last_updated: new Date().toISOString()
    };
  }
}

module.exports = EnhancedMasterManager;