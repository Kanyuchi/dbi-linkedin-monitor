const inquirer = require('inquirer');
const chalk = require('chalk');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

class LinkedInMonitorLauncher {
  constructor() {
    this.logo = `
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║    📊 LinkedIn Profile Monitor                               ║
║    🚀 Interactive Launcher                                   ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
`;
  }

  async start() {
    console.clear();
    console.log(chalk.cyan(this.logo));
    
    await this.checkSetup();
    await this.showMainMenu();
  }

  async checkSetup() {
    console.log(chalk.blue('🔍 Checking system setup...\n'));
    
    const checks = [
      { name: 'Node modules', check: () => fs.existsSync('./node_modules') },
      { name: 'Environment file', check: () => fs.existsSync('.env') },
      { name: 'Config file', check: () => fs.existsSync('./src/config/config.js') },
      { name: 'Downloads folder', check: () => fs.existsSync('./downloads') },
      { name: 'Database client', check: () => fs.existsSync('./src/database/supabase-client.js') }
    ];

    let allPassed = true;
    
    for (const check of checks) {
      const passed = check.check();
      const status = passed ? chalk.green('✅') : chalk.red('❌');
      console.log(`   ${status} ${check.name}`);
      if (!passed) allPassed = false;
    }

    if (!allPassed) {
      console.log(chalk.red('\n❌ Setup incomplete. Run: npm run setup\n'));
      process.exit(1);
    } else {
      console.log(chalk.green('\n✅ All checks passed!\n'));
    }
  }

  async showMainMenu() {
    const choices = [
      {
        name: '🚀 Start File Monitor (Watch for new downloads)',
        value: 'monitor'
      },
      {
        name: '📁 Process Existing Files (Manual processing)',
        value: 'manual'
      },
      {
        name: '📊 Open Dashboard (Static HTML)',
        value: 'dashboard'
      },
      {
        name: '🌐 Start Dashboard Server (Express server)',
        value: 'server'
      },
      {
        name: '🧪 Test System (Run with sample data)',
        value: 'test'
      },
      {
        name: '🔧 System Information',
        value: 'info'
      },
      {
        name: '📋 View Configuration',
        value: 'config'
      },
      {
        name: '🧹 Cleanup Old Data',
        value: 'cleanup'
      },
      {
        name: '❌ Exit',
        value: 'exit'
      }
    ];

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: choices,
        pageSize: 10
      }
    ]);

    await this.handleAction(action);
  }

  async handleAction(action) {
    switch (action) {
      case 'monitor':
        await this.startMonitor();
        break;
      case 'manual':
        await this.runManualProcess();
        break;
      case 'dashboard':
        await this.openDashboard();
        break;
      case 'server':
        await this.startDashboardServer();
        break;
      case 'test':
        await this.runTests();
        break;
      case 'info':
        await this.showSystemInfo();
        break;
      case 'config':
        await this.showConfiguration();
        break;
      case 'cleanup':
        await this.runCleanup();
        break;
      case 'exit':
        console.log(chalk.yellow('👋 Goodbye!'));
        process.exit(0);
        break;
      default:
        console.log(chalk.red('Unknown action'));
        await this.showMainMenu();
    }
  }

  async startMonitor() {
    console.log(chalk.blue('\n🚀 Starting LinkedIn Profile Monitor...\n'));
    console.log(chalk.gray('The system will now watch for new files in your downloads folder.'));
    console.log(chalk.gray('Use your Chrome extension to download LinkedIn data.'));
    console.log(chalk.gray('Press Ctrl+C to stop monitoring.\n'));
    
    await this.runScript('src/app.js');
  }

  async runManualProcess() {
    console.log(chalk.blue('\n📁 Processing existing files...\n'));
    
    const downloadPath = './downloads';
    const files = fs.existsSync(downloadPath) ? fs.readdirSync(downloadPath) : [];
    const validFiles = files.filter(file => 
      ['.csv', '.json', '.xlsx', '.xls'].includes(path.extname(file).toLowerCase())
    );

    if (validFiles.length === 0) {
      console.log(chalk.yellow('⚠️  No files found in downloads folder.'));
      console.log(chalk.gray('Please use your Chrome extension to download LinkedIn data first.\n'));
    } else {
      console.log(chalk.green(`Found ${validFiles.length} files to process:`));
      validFiles.forEach(file => console.log(chalk.gray(`   - ${file}`)));
      console.log('');
    }

    await this.runScript('src/manual-process.js');
  }

  async openDashboard() {
    const dashboardPath = path.resolve('./dashboard/index.html');
    
    if (!fs.existsSync(dashboardPath)) {
      console.log(chalk.red('❌ Dashboard file not found'));
      return;
    }

    console.log(chalk.blue('\n📊 Opening dashboard...\n'));
    console.log(chalk.green(`Dashboard: ${dashboardPath}`));
    console.log(chalk.yellow('Make sure you\'ve updated the Supabase credentials in the HTML file!\n'));

    // Try to open in default browser
    const open = await import('open');
    try {
      await open.default(`file://${dashboardPath}`);
      console.log(chalk.green('✅ Dashboard opened in browser'));
    } catch (error) {
      console.log(chalk.yellow('⚠️  Could not auto-open browser. Please open manually:'));
      console.log(chalk.gray(`   ${dashboardPath}`));
    }

    await this.returnToMenu();
  }

  async startDashboardServer() {
    console.log(chalk.blue('\n🌐 Starting dashboard server...\n'));
    console.log(chalk.gray('This will serve the dashboard on http://localhost:3000'));
    console.log(chalk.gray('Press Ctrl+C to stop the server.\n'));
    
    await this.runScript('src/dashboard-server.js');
  }

  async runTests() {
    console.log(chalk.blue('\n🧪 Running system tests...\n'));
    
    const tests = [
      { name: 'Database Connection', script: 'src/test-database.js' },
      { name: 'File Processing', script: 'src/test-processor.js' },
      { name: 'Configuration', script: 'src/test-config.js' }
    ];

    for (const test of tests) {
      console.log(chalk.blue(`Running: ${test.name}`));
      
      if (fs.existsSync(test.script)) {
        await this.runScript(test.script, false);
      } else {
        console.log(chalk.yellow(`⚠️  Test file not found: ${test.script}`));
      }
    }

    await this.returnToMenu();
  }

  async showSystemInfo() {
    console.log(chalk.blue('\n🔧 System Information\n'));
    
    const config = this.loadConfig();
    const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
    
    console.log(chalk.white('📦 Project Information:'));
    console.log(chalk.gray(`   Name: ${packageJson.name}`));
    console.log(chalk.gray(`   Version: ${packageJson.version}`));
    console.log(chalk.gray(`   Node Version: ${process.version}`));
    
    console.log(chalk.white('\n📁 Paths:'));
    console.log(chalk.gray(`   Downloads: ${config.DOWNLOAD_PATH || './downloads'}`));
    console.log(chalk.gray(`   Backups: ${config.BACKUP_PATH || './backups'}`));
    console.log(chalk.gray(`   Logs: ${config.LOGS_PATH || './logs'}`));
    
    console.log(chalk.white('\n👥 LinkedIn Profiles:'));
    if (config.LINKEDIN_PROFILES) {
      console.log(chalk.gray(`   Configured: ${config.LINKEDIN_PROFILES.length} profiles`));
      config.LINKEDIN_PROFILES.slice(0, 3).forEach(profile => {
        console.log(chalk.gray(`   - ${profile.name} (${profile.type})`));
      });
      if (config.LINKEDIN_PROFILES.length > 3) {
        console.log(chalk.gray(`   ... and ${config.LINKEDIN_PROFILES.length - 3} more`));
      }
    } else {
      console.log(chalk.red('   ❌ No profiles configured'));
    }
    
    console.log(chalk.white('\n⏰ Schedule:'));
    console.log(chalk.gray(`   Enabled: ${config.SCHEDULE?.enabled ? 'Yes' : 'No'}`));
    console.log(chalk.gray(`   Cron: ${config.SCHEDULE?.cron || 'Not set'}`));

    await this.returnToMenu();
  }

  async showConfiguration() {
    console.log(chalk.blue('\n📋 Current Configuration\n'));
    
    try {
      const config = this.loadConfig();
      
      console.log(chalk.white('🔗 LinkedIn Profiles:'));
      if (config.LINKEDIN_PROFILES && config.LINKEDIN_PROFILES.length > 0) {
        config.LINKEDIN_PROFILES.forEach((profile, index) => {
          console.log(chalk.green(`   ${index + 1}. ${profile.name}`));
          console.log(chalk.gray(`      ID: ${profile.id}`));
          console.log(chalk.gray(`      Type: ${profile.type}`));
          console.log(chalk.gray(`      URL: ${profile.url}`));
          console.log('');
        });
      } else {
        console.log(chalk.red('   ❌ No profiles configured'));
        console.log(chalk.yellow('   Edit src/config/config.js to add profiles\n'));
      }

      const { editConfig } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'editConfig',
          message: 'Would you like to edit the configuration file?',
          default: false
        }
      ]);

      if (editConfig) {
        const configPath = path.resolve('./src/config/config.js');
        console.log(chalk.blue(`\nConfiguration file: ${configPath}`));
        console.log(chalk.yellow('Please edit this file and restart the application.\n'));
      }

    } catch (error) {
      console.log(chalk.red('❌ Error loading configuration:'), error.message);
    }

    await this.returnToMenu();
  }

  async runCleanup() {
    console.log(chalk.blue('\n🧹 Database Cleanup\n'));
    
    const { confirmCleanup } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirmCleanup',
        message: 'This will delete old data from the database. Continue?',
        default: false
      }
    ]);

    if (!confirmCleanup) {
      await this.returnToMenu();
      return;
    }

    const { days } = await inquirer.prompt([
      {
        type: 'number',
        name: 'days',
        message: 'Delete data older than how many days?',
        default: 90,
        validate: (input) => input > 0 || 'Please enter a positive number'
      }
    ]);

    console.log(chalk.blue(`\nCleaning up data older than ${days} days...`));
    
    try {
      const SupabaseClient = require('./src/database/supabase-client');
      const client = new SupabaseClient();
      const result = await client.cleanupOldData(days);
      
      console.log(chalk.green(`✅ Cleanup completed:`));
      console.log(chalk.gray(`   Posts deleted: ${result.postsDeleted}`));
      console.log(chalk.gray(`   Metrics deleted: ${result.metricsDeleted}`));
      
    } catch (error) {
      console.log(chalk.red('❌ Cleanup failed:'), error.message);
    }

    await this.returnToMenu();
  }

  async runScript(scriptPath, returnToMenu = true) {
    return new Promise((resolve) => {
      const child = spawn('node', [scriptPath], {
        stdio: 'inherit',
        cwd: process.cwd()
      });

      child.on('close', async (code) => {
        if (code !== 0) {
          console.log(chalk.red(`\n❌ Process exited with code ${code}`));
        } else {
          console.log(chalk.green('\n✅ Process completed successfully'));
        }
        
        if (returnToMenu) {
          await this.returnToMenu();
        }
        resolve();
      });

      child.on('error', (error) => {
        console.log(chalk.red('❌ Error running script:'), error.message);
        if (returnToMenu) {
          this.returnToMenu();
        }
        resolve();
      });
    });
  }

  loadConfig() {
    try {
      // Clear require cache to get fresh config
      delete require.cache[require.resolve('./src/config/config.js')];
      return require('./src/config/config.js');
    } catch (error) {
      console.log(chalk.red('❌ Error loading config:'), error.message);
      return {};
    }
  }

  async returnToMenu() {
    console.log('');
    const { returnToMenu } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'returnToMenu',
        message: 'Return to main menu?',
        default: true
      }
    ]);

    if (returnToMenu) {
      await this.showMainMenu();
    } else {
      console.log(chalk.yellow('👋 Goodbye!'));
      process.exit(0);
    }
  }
}

// Start the launcher
if (require.main === module) {
  const launcher = new LinkedInMonitorLauncher();
  
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n\n👋 Goodbye!'));
    process.exit(0);
  });

  launcher.start().catch(error => {
    console.error(chalk.red('Fatal error:'), error);
    process.exit(1);
  });
}

module.exports = LinkedInMonitorLauncher;