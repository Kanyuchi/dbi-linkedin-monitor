require('dotenv').config();

const config = {
  // File paths - using your existing setup
  DOWNLOAD_PATH: process.env.DOWNLOADS_FOLDER || process.env.DOWNLOAD_PATH || 'D:/DBI_LINKEDIN/download',
  BACKUP_PATH: process.env.PROCESSED_FOLDER || process.env.BACKUP_PATH || './processed',
  LOGS_PATH: process.env.LOGS_PATH || './logs',

  // LinkedIn profiles to monitor - DBI TEAM PROFILES (EXACT MATCH)
  LINKEDIN_PROFILES: [
    {
      id: 'rasmus-c-beck',
      name: 'Rasmus C. Beck',
      url: 'https://www.linkedin.com/in/rasmus-c-beck-201454138/',
      type: 'individual',
      position: 'Geschäftsführer (CEO)',
      priority: 1,
      expectedFollowers: 7576 // Updated 2025-10-13 (+17 from 7559)
    },
    {
      id: 'marc-oliver-haenig',
      name: 'Marc Oliver Hänig',
      url: 'https://www.linkedin.com/in/marc-oliver-h%C3%A4nig-84936b20a/',
      type: 'individual',
      position: 'Leiter Strategische Kommunikation und Pressesprecher',
      priority: 2,
      expectedFollowers: 3532 // Updated 2025-10-13 (+34 from 3498)
    },
    {
      id: 'niklas-becker',
      name: 'Niklas Becker',
      url: 'https://www.linkedin.com/in/beckerniklas/',
      type: 'individual',
      position: 'Hydrogen & Sustainability',
      priority: 3,
      expectedFollowers: 2020 // Updated 2025-10-13 (+6 from 2014)
    },
    {
      id: 'joyce-juppien',
      name: 'Joyce Juppien',
      url: 'https://www.linkedin.com/in/joyce-juppien-75353619a/',
      type: 'individual',
      position: 'M.A. Media & Communication Management | Hub-Managerin',
      priority: 4,
      expectedFollowers: 909 // Updated 2025-10-13 (+2 from 907)
    },
    {
      id: 'sabine-rottmann',
      name: 'Sabine Rottmann',
      url: 'https://www.linkedin.com/in/sabine-rottmann/',
      type: 'individual',
      position: 'Head of Finance and HR',
      priority: 5,
      expectedFollowers: 1097 // Updated 2025-10-13 (+1 from 1096)
    },
    {
      id: 'jan-tiemann',
      name: 'Jan Tiemann',
      url: 'https://www.linkedin.com/in/jan-tiemann-087ab8195/',
      type: 'individual',
      position: 'HUB-Manager Citymanagement & Quartiersentwicklung',
      priority: 6,
      expectedFollowers: 1700 // Updated 2025-10-13 (+5 from 1695)
    },
    {
      id: 'dominik-bartz',
      name: 'Dominik Bartz',
      url: 'https://www.linkedin.com/in/dominik-bartz/',
      type: 'individual',
      position: 'Internationale Geschäftsentwicklung & Standortstrategie',
      priority: 7,
      expectedFollowers: 1061 // Updated 2025-10-13 (+4 from 1057)
    },
    {
      id: 'boerje-wichert',
      name: 'Börje Wichert',
      url: 'https://www.linkedin.com/in/b%C3%B6rje-wichert-4a54b483/',
      type: 'individual',
      position: 'Prokurist | Leiter Projektentwicklung und Europa',
      priority: 8,
      expectedFollowers: 1685 // Updated 2025-10-13 (+3 from 1682)
    },
    {
      id: 'klaus-wulfert',
      name: 'Klaus Wulfert',
      url: 'https://www.linkedin.com/in/klaus-wulfert-69508a2b1/',
      type: 'individual',
      position: 'HUB-Manager Unternehmens- & Investitionsservice',
      priority: 9,
      expectedFollowers: 428 // Updated 2025-10-13 (no change)
    },
    {
      id: 'claudia-beckmann',
      name: 'Claudia Beckmann',
      url: 'https://www.linkedin.com/in/claudia-beckmann-784813111/',
      type: 'individual',
      position: 'HUB Manager Fachkräfte und Regionale Kooperationen',
      priority: 10,
      expectedFollowers: 346 // Updated 2025-10-13 (+4 from 342)
    },
    {
      id: 'tatenda-kondo',
      name: 'Tatenda Kondo',
      url: 'https://www.linkedin.com/in/tatenda-kondo-302832275/',
      type: 'individual',
      position: 'Diversity and Inclusion | Education & Training',
      priority: 11,
      expectedFollowers: 227 // Updated 2025-10-13 (+5 from 222)
    }
  ],

  // Schedule settings - using your existing cron expressions
  SCHEDULE: {
    enabled: true,
    cron: process.env.COLLECTION_SCHEDULE || '0 9 * * 1', // Monday 9am
    cleanupCron: process.env.CLEANUP_SCHEDULE || '0 2 * * *', // Daily 2am
    timezone: 'Europe/Berlin'
  },

  // Processing settings
  PROCESSING: {
    batchSize: parseInt(process.env.BATCH_SIZE) || 100,
    maxRetries: parseInt(process.env.MAX_RETRIES) || 3,
    retryDelay: parseInt(process.env.PROCESSING_DELAY) || 2000,
    fileWatchDelay: 2000,
    autoBackup: true,
    cleanupAfterDays: parseInt(process.env.CLEANUP_DAYS) || 90,
    autoProcess: process.env.AUTO_PROCESS === 'true'
  },

  // Dashboard settings - using your existing Netlify dashboard
  DASHBOARD: {
    url: process.env.DASHBOARD_URL || 'https://dbilpd.netlify.app',
    password: process.env.DASHBOARD_PASSWORD,
    port: parseInt(process.env.API_PORT) || 3001,
    refreshInterval: 30000,
    maxPostsToShow: 50,
    enableRealtime: true
  },

  // File format settings - using your existing patterns
  FILE_FORMATS: {
    supported: (process.env.WATCH_EXTENSIONS || '.csv,.xlsx,.xls,.json').split(','),
    fileNamePatterns: [
      process.env.EXTENSION_DATA_PATTERN || 'LI_POSTS_*',
      'linkedin',
      'li_posts',
      'posts'
    ]
  },

  // Notification settings
  NOTIFICATIONS: {
    enabled: process.env.EMAIL_ENABLED === 'true',
    types: {
      weeklyReminder: true,
      processingComplete: true,
      errors: true
    },
    email: {
      smtp: {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        user: process.env.SMTP_USER,
        password: process.env.SMTP_PASS
      },
      recipients: process.env.NOTIFICATION_RECIPIENTS ? 
        process.env.NOTIFICATION_RECIPIENTS.split(',') : ['socials@duisburg.business']
    }
  },

  // LinkedIn API settings (for future automation)
  LINKEDIN_API: {
    email: process.env.LINKEDIN_EMAIL,
    password: process.env.LINKEDIN_PASSWORD,
    clientId: process.env.LINKEDIN_CLIENT_ID,
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
    accessToken: process.env.LINKEDIN_ACCESS_TOKEN,
    apiVersion: process.env.LINKEDIN_API_VERSION || '202407'
  },

  // Database settings
  DATABASE: {
    maxRetries: 3,
    retryDelay: 2000,
    batchSize: parseInt(process.env.BATCH_SIZE) || 100,
    enableCleanup: true
  },

  // API settings
  API: {
    port: parseInt(process.env.API_PORT) || 3001,
    secret: process.env.API_SECRET || 'dbi-linkedin-automation-2024-secure-key'
  },

  // Logging settings
  LOGGING: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || './logs/automation.log'
  }
};

// Validation function
function validateConfig() {
  const errors = [];

  // Check required environment variables
  if (!process.env.SUPABASE_URL) {
    errors.push('Missing SUPABASE_URL environment variable');
  }

  if (!process.env.SUPABASE_ANON_KEY) {
    errors.push('Missing SUPABASE_ANON_KEY environment variable');
  }

  // Validate LinkedIn profiles
  if (!config.LINKEDIN_PROFILES || config.LINKEDIN_PROFILES.length === 0) {
    errors.push('No LinkedIn profiles configured');
  }

  config.LINKEDIN_PROFILES.forEach((profile, index) => {
    if (!profile.id || !profile.name || !profile.url) {
      errors.push(`LinkedIn profile ${index + 1} is missing required fields (id, name, url)`);
    }

    if (profile.url && !profile.url.includes('linkedin.com')) {
      errors.push(`LinkedIn profile ${index + 1} has invalid URL: ${profile.url}`);
    }
  });

  // Validate cron expression
  const cronRegex = /^[0-9,\-\*\/]+ [0-9,\-\*\/]+ [0-9,\-\*\/]+ [0-9,\-\*\/]+ [0-9,\-\*\/]+$/;
  if (!cronRegex.test(config.SCHEDULE.cron)) {
    errors.push(`Invalid cron expression: ${config.SCHEDULE.cron}`);
  }

  return errors;
}

// Helper functions
function getProfileById(id) {
  return config.LINKEDIN_PROFILES.find(profile => profile.id === id);
}

function getCompanyProfiles() {
  return config.LINKEDIN_PROFILES.filter(profile => profile.type === 'company');
}

function getIndividualProfiles() {
  return config.LINKEDIN_PROFILES.filter(profile => profile.type === 'individual');
}

function addProfile(profile) {
  if (!profile.id || !profile.name || !profile.url) {
    throw new Error('Profile must have id, name, and url');
  }

  const exists = config.LINKEDIN_PROFILES.find(p => p.id === profile.id);
  if (exists) {
    throw new Error(`Profile with id '${profile.id}' already exists`);
  }

  config.LINKEDIN_PROFILES.push({
    id: profile.id,
    name: profile.name,
    url: profile.url,
    type: profile.type || 'individual'
  });
}

function removeProfile(id) {
  const index = config.LINKEDIN_PROFILES.findIndex(profile => profile.id === id);
  if (index === -1) {
    throw new Error(`Profile with id '${id}' not found`);
  }

  config.LINKEDIN_PROFILES.splice(index, 1);
}

module.exports = {
  ...config,
  validateConfig,
  getProfileById,
  getCompanyProfiles,
  getIndividualProfiles,
  addProfile,
  removeProfile
};