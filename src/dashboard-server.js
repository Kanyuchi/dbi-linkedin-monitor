const express = require('express');
const cors = require('cors');
const path = require('path');
const chalk = require('chalk');

const SupabaseClient = require('./database/supabase-client');
const config = require('./config/config');

class DashboardServer {
  constructor() {
    this.app = express();
    this.port = config.DASHBOARD.port || 3000;
    this.supabaseClient = new SupabaseClient();
    
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    // Enable CORS for all routes
    this.app.use(cors());
    
    // Parse JSON bodies
    this.app.use(express.json());
    
    // Serve static files from dashboard directory
    this.app.use(express.static(path.join(__dirname, '../dashboard')));
    
    // Request logging
    this.app.use((req, res, next) => {
      console.log(chalk.gray(`${new Date().toISOString()} - ${req.method} ${req.path}`));
      next();
    });
  }

  setupRoutes() {
    // API Routes
    this.app.get('/api/health', this.handleHealth.bind(this));
    this.app.get('/api/summary', this.handleSummary.bind(this));
    this.app.get('/api/metrics', this.handleMetrics.bind(this));
    this.app.get('/api/posts', this.handlePosts.bind(this));
    this.app.get('/api/profiles', this.handleProfiles.bind(this));
    this.app.get('/api/trends', this.handleTrends.bind(this));
    
    // Dashboard route
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '../dashboard/index.html'));
    });
    
    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({ error: 'Not found' });
    });
    
    // Error handler
    this.app.use((error, req, res, next) => {
      console.error(chalk.red('Server error:'), error);
      res.status(500).json({ error: 'Internal server error' });
    });
  }

  async handleHealth(req, res) {
    try {
      const dbConnected = await this.supabaseClient.testConnection();
      
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: dbConnected ? 'connected' : 'disconnected',
        version: require('../package.json').version
      });
    } catch (error) {
      res.status(500).json({
        status: 'error',
        error: error.message
      });
    }
  }

  async handleSummary(req, res) {
    try {
      const dashboardData = await this.supabaseClient.getDashboardData();
      
      // Calculate summary statistics
      const weeklyMetrics = dashboardData.weeklyMetrics || [];
      const summary = {
        totalProfiles: new Set(weeklyMetrics.map(m => m.profile_id)).size,
        totalPosts: weeklyMetrics.reduce((sum, m) => sum + (m.total_posts || 0), 0),
        totalEngagement: weeklyMetrics.reduce((sum, m) => sum + (m.total_engagement || 0), 0),
        avgEngagement: weeklyMetrics.length > 0 ? 
          Math.round(weeklyMetrics.reduce((sum, m) => sum + (m.avg_engagement || 0), 0) / weeklyMetrics.length) : 0,
        lastUpdated: dashboardData.lastUpdated
      };
      
      res.json(summary);
    } catch (error) {
      console.error(chalk.red('Summary API error:'), error);
      res.status(500).json({ error: error.message });
    }
  }

  async handleMetrics(req, res) {
    try {
      const { days = 30, profile_id } = req.query;
      
      let metrics;
      if (profile_id) {
        metrics = await this.supabaseClient.getProfileMetrics(profile_id, parseInt(days));
      } else {
        metrics = await this.supabaseClient.getWeeklySummary();
      }
      
      res.json(metrics);
    } catch (error) {
      console.error(chalk.red('Metrics API error:'), error);
      res.status(500).json({ error: error.message });
    }
  }

  async handlePosts(req, res) {
    try {
      const { limit = 20, profile_id, min_engagement } = req.query;
      
      let posts = await this.supabaseClient.getTopPosts(parseInt(limit));
      
      // Filter by profile if specified
      if (profile_id) {
        posts = posts.filter(post => post.profile_id === profile_id);
      }
      
      // Filter by minimum engagement if specified
      if (min_engagement) {
        posts = posts.filter(post => post.total_engagement >= parseInt(min_engagement));
      }
      
      res.json(posts);
    } catch (error) {
      console.error(chalk.red('Posts API error:'), error);
      res.status(500).json({ error: error.message });
    }
  }

  async handleProfiles(req, res) {
    try {
      const profiles = await this.supabaseClient.getProfileList();
      res.json(profiles);
    } catch (error) {
      console.error(chalk.red('Profiles API error:'), error);
      res.status(500).json({ error: error.message });
    }
  }

  async handleTrends(req, res) {
    try {
      const { weeks = 8 } = req.query;
      
      // This would need a custom query to get weekly trends
      // For now, return the weekly summary
      const metrics = await this.supabaseClient.getWeeklySummary();
      
      // Group by week and calculate trends
      const weekMap = new Map();
      metrics.forEach(metric => {
        const week = metric.week_start || this.getWeekStart(metric.date);
        const existing = weekMap.get(week) || {
          week,
          totalEngagement: 0,
          totalPosts: 0,
          profileCount: 0
        };
        
        existing.totalEngagement += metric.total_engagement || 0;
        existing.totalPosts += metric.total_posts || 0;
        existing.profileCount++;
        
        weekMap.set(week, existing);
      });
      
      const trends = Array.from(weekMap.values())
        .sort((a, b) => new Date(a.week) - new Date(b.week))
        .slice(-parseInt(weeks));
      
      res.json(trends);
    } catch (error) {
      console.error(chalk.red('Trends API error:'), error);
      res.status(500).json({ error: error.message });
    }
  }

  getWeekStart(dateStr) {
    const date = new Date(dateStr);
    const day = date.getDay();
    const diff = date.getDate() - day;
    return new Date(date.setDate(diff)).toISOString().split('T')[0];
  }

  async start() {
    try {
      // Test database connection
      console.log(chalk.blue('🔍 Testing database connection...'));
      const connected = await this.supabaseClient.testConnection();
      
      if (!connected) {
        console.log(chalk.red('❌ Database connection failed'));
        console.log(chalk.yellow('Please check your Supabase configuration in .env'));
        return;
      }

      // Start server
      this.app.listen(this.port, () => {
        console.log(chalk.green.bold('\n🌐 Dashboard Server Started!\n'));
        console.log(chalk.blue('📊 Dashboard URL: ') + chalk.white(`http://localhost:${this.port}`));
        console.log(chalk.blue('🔗 API Health: ') + chalk.white(`http://localhost:${this.port}/api/health`));
        console.log(chalk.blue('📈 API Summary: ') + chalk.white(`http://localhost:${this.port}/api/summary`));
        
        console.log(chalk.gray('\n📋 Available API Endpoints:'));
        console.log(chalk.gray('   GET /api/health     - Server health check'));
        console.log(chalk.gray('   GET /api/summary    - Dashboard summary'));
        console.log(chalk.gray('   GET /api/metrics    - Profile metrics'));
        console.log(chalk.gray('   GET /api/posts      - Top posts'));
        console.log(chalk.gray('   GET /api/profiles   - Profile list'));
        console.log(chalk.gray('   GET /api/trends     - Weekly trends'));
        
        console.log(chalk.yellow('\n💡 Note: The dashboard will still need Supabase credentials'));
        console.log(chalk.yellow('   configured in dashboard/index.html for direct client access.'));
        
        console.log(chalk.gray('\n⏹️  Press Ctrl+C to stop the server\n'));
      });

    } catch (error) {
      console.error(chalk.red('❌ Failed to start dashboard server:'), error.message);
      process.exit(1);
    }
  }
}

// Start server if this file is executed directly
if (require.main === module) {
  const server = new DashboardServer();
  
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n👋 Dashboard server stopped'));
    process.exit(0);
  });

  server.start();
}

module.exports = DashboardServer;