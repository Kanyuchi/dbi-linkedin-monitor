const fs = require('fs');
const path = require('path');
const Papa = require('papaparse');
const XLSX = require('xlsx');
const moment = require('moment');
const chalk = require('chalk');

class FileProcessor {
  constructor() {
    this.supportedFormats = ['.csv', '.json', '.xlsx', '.xls'];
  }

  async processFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const fileName = path.basename(filePath);

    console.log(chalk.blue(`📄 Processing ${fileName} (${ext})`));

    try {
      let rawData;

      switch (ext) {
        case '.csv':
          rawData = await this.processCsvFile(filePath);
          break;
        case '.json':
          rawData = await this.processJsonFile(filePath);
          break;
        case '.xlsx':
        case '.xls':
          rawData = await this.processExcelFile(filePath);
          break;
        default:
          throw new Error(`Unsupported file format: ${ext}`);
      }

      if (!rawData || rawData.length === 0) {
        console.log(chalk.yellow(`⚠️  No data found in ${fileName}`));
        return [];
      }

      // Transform to standardized format
      const transformedData = this.transformToStandardFormat(rawData, fileName);
      
      console.log(chalk.green(`✅ Processed ${transformedData.posts.length} posts, ${transformedData.metrics.length} metrics`));
      
      return transformedData;

    } catch (error) {
      console.error(chalk.red(`❌ Error processing ${fileName}:`), error.message);
      throw error;
    }
  }

  async processCsvFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    
    return new Promise((resolve, reject) => {
      Papa.parse(content, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            console.log(chalk.yellow(`⚠️  CSV parse warnings:`, results.errors));
          }
          resolve(results.data);
        },
        error: (error) => reject(error)
      });
    });
  }

  async processJsonFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');

    try {
      const jsonData = JSON.parse(content);

      // Store profile metadata (like follower_count) for later use
      this.profileMetadata = {
        follower_count: jsonData.follower_count || 0,
        profile_name: jsonData.profile_name || '',
        profile_url: jsonData.profile_url || '',
        profile_id: jsonData.profile_id || '',
        extracted_at: jsonData.extracted_at || new Date().toISOString()
      };

      // Handle both array and object formats
      if (Array.isArray(jsonData)) {
        return jsonData;
      } else if (jsonData.posts && Array.isArray(jsonData.posts)) {
        return jsonData.posts;
      } else if (jsonData.data && Array.isArray(jsonData.data)) {
        return jsonData.data;
      } else {
        // Single object, wrap in array
        return [jsonData];
      }
    } catch (error) {
      throw new Error(`Invalid JSON format: ${error.message}`);
    }
  }

  async processExcelFile(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    return XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: ''
    }).map((row, index) => {
      if (index === 0) return null; // Skip header
      
      // Map array to object based on header row
      const headers = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0];
      const obj = {};
      headers.forEach((header, i) => {
        obj[header] = row[i] || '';
      });
      return obj;
    }).filter(Boolean);
  }

  filterOwnPosts(rawData, fileName) {
    if (!rawData || rawData.length === 0) {
      return [];
    }

    // Extract expected profile name from filename or first post that matches the profile
    const expectedProfileName = this.getExpectedProfileName(fileName, rawData);

    if (!expectedProfileName) {
      console.log(chalk.yellow(`⚠️  Could not determine profile owner for ${fileName}`));
      return rawData; // Fallback to original behavior if we can't determine profile owner
    }

    // Filter to only include posts where fullName matches the expected profile owner
    const ownPosts = rawData.filter(post => {
      const fullName = post.fullName || post.author || post.profile_name || '';
      return fullName === expectedProfileName;
    });

    console.log(chalk.blue(`📊 Filtered ${rawData.length} total posts → ${ownPosts.length} own posts for ${expectedProfileName}`));

    return ownPosts;
  }

  getExpectedProfileName(fileName, rawData) {
    console.log(chalk.blue(`🔍 Determining profile owner for: ${fileName}`));

    // Strategy 1: Extract profile ID from filename
    const profileIdMatch = fileName.match(/urn_li_fsd_profile_([^_\.]+)/);
    if (profileIdMatch) {
      const profileId = profileIdMatch[1];
      console.log(chalk.gray(`   📋 Found profile ID in filename: ${profileId}`));

      // Find the profile name that corresponds to this ID
      const profilePosts = rawData.filter(post => {
        const postUrl = post.profileUrl || '';
        return postUrl.includes(profileId);
      });

      if (profilePosts.length > 0) {
        const ownerName = profilePosts[0].fullName || profilePosts[0].author || profilePosts[0].profile_name;
        console.log(chalk.green(`   ✅ Profile owner: ${ownerName} (${profilePosts.length} matching posts)`));
        return ownerName;
      }
    }

    // Strategy 2: Find the person with the most posts (likely the profile owner)
    const nameCounts = {};
    rawData.forEach(post => {
      const fullName = post.fullName || post.author || post.profile_name || '';
      if (fullName) {
        nameCounts[fullName] = (nameCounts[fullName] || 0) + 1;
      }
    });

    if (Object.keys(nameCounts).length > 0) {
      // Sort by post count and get the top contributor
      const sortedProfiles = Object.entries(nameCounts)
        .sort(([,a], [,b]) => b - a);

      const [topName, topCount] = sortedProfiles[0];
      const totalPosts = Object.values(nameCounts).reduce((a, b) => a + b, 0);
      const percentage = ((topCount / totalPosts) * 100).toFixed(1);

      console.log(chalk.blue(`   📊 Top contributors:`));
      sortedProfiles.slice(0, 3).forEach(([name, count]) => {
        const pct = ((count / totalPosts) * 100).toFixed(1);
        console.log(chalk.gray(`      ${name}: ${count} posts (${pct}%)`));
      });

      // If someone has more than 30% of posts, they're likely the owner
      if (percentage > 30) {
        console.log(chalk.green(`   ✅ Profile owner: ${topName} (${percentage}% of posts)`));
        return topName;
      }
    }

    // Strategy 3: Use config to map filename to expected name
    try {
      const config = require('../config/config');

      for (const profile of config.LINKEDIN_PROFILES) {
        const urlParts = [
          profile.url.split('/in/')[1]?.split('/')[0],
          profile.id,
          profile.name.toLowerCase().replace(/\s+/g, '-')
        ].filter(Boolean);

        for (const part of urlParts) {
          if (fileName.toLowerCase().includes(part.toLowerCase())) {
            console.log(chalk.green(`   ✅ Matched config profile: ${profile.name}`));
            return profile.name;
          }
        }
      }
    } catch (error) {
      console.log(chalk.yellow(`   ⚠️  Config matching failed: ${error.message}`));
    }

    // If we get here, we couldn't determine the owner
    console.log(chalk.red(`   ❌ Could not determine profile owner`));
    console.log(chalk.yellow(`   ⚠️  Will process ALL posts (may cause inflated metrics)`));
    return null;
  }

  transformToStandardFormat(rawData, fileName) {
    const posts = [];

    // Filter to only include posts from the profile owner, not shared/reposted content
    const ownPosts = this.filterOwnPosts(rawData, fileName);
    const profileMetrics = this.extractProfileMetrics(ownPosts, fileName);

    ownPosts.forEach((row, index) => {
      try {
        const post = this.transformPost(row, fileName);
        if (post) {
          posts.push(post);
        }
      } catch (error) {
        console.log(chalk.yellow(`⚠️  Skipping row ${index + 1}: ${error.message}`));
      }
    });

    return {
      posts: posts,
      metrics: [profileMetrics]
    };
  }

  transformPost(row, fileName) {
    // Handle different field naming conventions from the extension
    const permalink = row.permalink || row.url || row.post_url || '';
    const text = row.text || row.content || row.post_text || row.description || '';
    const likes = this.parseNumber(row.likes || row.like_count || row.reactions || 0);
    const comments = this.parseNumber(row.comments || row.comment_count || 0);
    const shares = this.parseNumber(row.shares || row.share_count || row.reposts || 0);
    const fullName = row.fullName || row.author || row.profile_name || row.name || '';
    const profileUrl = row.profileUrl || row.profile_url || row.author_url || '';
    
    // Parse publish date
    let publishDate = this.parseDate(row.publishDate || row.publish_date || row.created_at || row.date);
    
    // Extract profile ID - prefer profileMetadata.profile_id if available
    const profileId = this.profileMetadata?.profile_id ||
                      this.extractProfileId(profileUrl, fullName, fileName);

    // Convert LinkedIn profile ID to manager ID (remove trailing numbers)
    // e.g., "rasmus-c-beck-201454138" -> "rasmus-c-beck"
    const managerId = this.convertToManagerId(profileId);

    // Determine week number from extraction date (stored in profileMetadata)
    // Monday 9 AM extraction captures previous week's activity
    const extractionDate = this.profileMetadata?.extracted_at || new Date().toISOString();
    const weekNumber = moment(extractionDate).isoWeek();

    // Get follower count from profile metadata (extracted from JSON)
    const followerCount = this.profileMetadata?.follower_count || 0;

    // Determine post type based on content
    const postType = row.images ? 'Bild' :
                     row.videoUrl || row.video_url ? 'Video' :
                     row.documentUrl || row.document_url ? 'Dokument' :
                     'Text';

    return {
      // id is auto-generated by database, do not provide
      manager_id: managerId,  // linkedin_data uses manager_id
      week: `KW ${weekNumber}`,  // Add week tag based on extraction date
      followers: followerCount,   // Add follower count from extraction
      post_topic: text.substring(0, 100), // First 100 chars as topic
      post_link: permalink,
      likes: likes,
      comments: comments,
      shares: shares,
      post_type: postType,
      complete_post: text.substring(0, 5000), // Full text in complete_post
      ctr: 0  // CTR not available from extraction
    };
  }

  extractProfileMetrics(rawData, fileName) {
    if (!rawData || rawData.length === 0) {
      return this.createEmptyMetrics(fileName);
    }

    // Get profile info from first post
    const firstPost = rawData[0];
    const profileId = this.extractProfileId(
      firstPost.profileUrl || firstPost.profile_url,
      firstPost.fullName || firstPost.author,
      fileName
    );
    const profileName = firstPost.fullName || firstPost.author || firstPost.profile_name || 'Unknown';

    // Get follower count - priority: extracted data > config
    let followers = 0;

    // First try to get from extracted JSON metadata
    if (this.profileMetadata && this.profileMetadata.follower_count) {
      followers = this.profileMetadata.follower_count;
      console.log(chalk.green(`   👥 Using extracted follower count: ${followers.toLocaleString()}`));
    } else {
      // Fallback to config
      try {
        const config = require('../config/config');
        const configProfile = config.LINKEDIN_PROFILES.find(p =>
          p.name === profileName ||
          p.url.includes(profileId) ||
          profileName.includes(p.name.split(' ')[0]) // Match by first name
        );
        if (configProfile && configProfile.expectedFollowers) {
          followers = configProfile.expectedFollowers;
          console.log(chalk.blue(`   👥 Using config follower count: ${followers.toLocaleString()}`));
        }
      } catch (error) {
        console.log(chalk.yellow(`   ⚠️  Could not get follower count from config: ${error.message}`));
      }
    }

    // Calculate aggregated metrics
    const totalPosts = rawData.length;
    const totalLikes = rawData.reduce((sum, post) => sum + this.parseNumber(post.likes || 0), 0);
    const totalComments = rawData.reduce((sum, post) => sum + this.parseNumber(post.comments || 0), 0);
    const totalShares = rawData.reduce((sum, post) => sum + this.parseNumber(post.shares || 0), 0);
    const totalEngagement = totalLikes + totalComments + totalShares;

    return {
      profile_id: profileId,
      profile_name: profileName,
      profile_url: firstPost.profileUrl || firstPost.profile_url || '',
      followers: followers,
      date: moment().format('YYYY-MM-DD'),
      total_posts: totalPosts,
      total_likes: totalLikes,
      total_comments: totalComments,
      total_shares: totalShares,
      total_engagement: totalEngagement,
      avg_engagement: totalPosts > 0 ? Math.round(totalEngagement / totalPosts) : 0,
      avg_likes: totalPosts > 0 ? Math.round(totalLikes / totalPosts) : 0,
      avg_comments: totalPosts > 0 ? Math.round(totalComments / totalPosts) : 0,
      avg_shares: totalPosts > 0 ? Math.round(totalShares / totalPosts) : 0,
      week_start: moment().startOf('isoWeek').format('YYYY-MM-DD'),
      extracted_at: new Date().toISOString(),
      source_file: fileName
    };
  }

  extractProfileId(profileUrl, profileName, fileName) {
    // Try to extract from URL first
    if (profileUrl) {
      const urlMatch = profileUrl.match(/\/in\/([^\/\?]+)/);
      if (urlMatch) {
        return urlMatch[1];
      }
      
      // Handle company pages
      const companyMatch = profileUrl.match(/\/company\/([^\/\?]+)/);
      if (companyMatch) {
        return companyMatch[1];
      }
    }

    // Try to extract from filename
    const fileMatch = fileName.match(/urn_li_fs_profile_([^_\.]+)/);
    if (fileMatch) {
      return fileMatch[1];
    }

    // Fallback to cleaned profile name
    if (profileName) {
      return profileName.toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    }

    // Last resort - use filename
    return fileName.replace(/\.[^/.]+$/, "").toLowerCase();
  }

  convertToManagerId(profileId) {
    // Database manager IDs are like "rasmus-c-beck", "marc-oliver-haenig", "boerje-wichert"
    // LinkedIn profile IDs are like "rasmus-c-beck-201454138", "marc-oliver-h%C3%A4nig-84936b20a"

    // 1. URL decode (e.g., "h%C3%A4nig" -> "hänig")
    let managerId = decodeURIComponent(profileId);

    // 2. Remove trailing hyphen + alphanumeric pattern (e.g., "-201454138" or "-84936b20a")
    managerId = managerId.replace(/-[a-z0-9]+$/i, '');

    // 3. Convert special characters to match database format
    //    ä -> ae, ö -> oe, ü -> ue, ß -> ss
    managerId = managerId
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss');

    return managerId;
  }

  generatePostId(permalink, profileId) {
    if (permalink) {
      const match = permalink.match(/activity-(\d+)/);
      if (match) {
        return match[1];
      }
    }
    
    // Generate a hash-like ID
    return `${profileId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  parseNumber(value) {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      // Handle "1.2K", "5M" etc.
      const match = value.match(/^(\d+(?:\.\d+)?)\s*([KMB]?)$/i);
      if (match) {
        const num = parseFloat(match[1]);
        const unit = match[2].toUpperCase();
        switch (unit) {
          case 'K': return Math.round(num * 1000);
          case 'M': return Math.round(num * 1000000);
          case 'B': return Math.round(num * 1000000000);
          default: return Math.round(num);
        }
      }
      return parseInt(value) || 0;
    }
    return 0;
  }

  parseDate(dateStr) {
    if (!dateStr) return moment().format('YYYY-MM-DD');

    // Handle relative dates like "2w", "3d", "4yr"
    const relativeMatch = dateStr.toString().match(/^(\d+)(w|d|mo|yr)$/);
    if (relativeMatch) {
      const num = parseInt(relativeMatch[1]);
      const unit = relativeMatch[2];
      
      let momentDate = moment();
      switch (unit) {
        case 'w': momentDate = momentDate.subtract(num, 'weeks'); break;
        case 'd': momentDate = momentDate.subtract(num, 'days'); break;
        case 'mo': momentDate = momentDate.subtract(num, 'months'); break;
        case 'yr': momentDate = momentDate.subtract(num, 'years'); break;
      }
      return momentDate.format('YYYY-MM-DD');
    }

    // Try to parse as regular date
    const parsedDate = moment(dateStr);
    if (parsedDate.isValid()) {
      return parsedDate.format('YYYY-MM-DD');
    }

    // Fallback to today
    return moment().format('YYYY-MM-DD');
  }

  createEmptyMetrics(fileName) {
    return {
      profile_id: 'unknown',
      profile_name: 'Unknown Profile',
      profile_url: '',
      date: moment().format('YYYY-MM-DD'),
      total_posts: 0,
      total_likes: 0,
      total_comments: 0,
      total_shares: 0,
      total_engagement: 0,
      avg_engagement: 0,
      avg_likes: 0,
      avg_comments: 0,
      avg_shares: 0,
      week_start: moment().startOf('isoWeek').format('YYYY-MM-DD'),
      extracted_at: new Date().toISOString(),
      source_file: fileName
    };
  }
}

module.exports = FileProcessor;