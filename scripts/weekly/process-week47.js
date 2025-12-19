const fs = require('fs');
const path = require('path');
const config = require('./src/config/config');
const { urnMappings, urnToProfile } = require('./src/utils/manager-mapping');

const profileDownloads = path.join(__dirname, 'profile_downloads');
const downloadDate = new Date('2024-11-24');
const week47Start = new Date('2024-11-18');
const week47End = new Date('2024-11-24T23:59:59');

function parseRelativeDate(relativeStr, baseDate) {
  relativeStr = relativeStr.trim().toLowerCase();
  const now = new Date(baseDate);

  if (relativeStr === 'now' || relativeStr === 'just now') return now;

  const match = relativeStr.match(/^(\d+)([a-z]+)$/);
  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2];
  const date = new Date(now);

  if (unit === 'w') {
    date.setDate(date.getDate() - (value * 7));
  } else if (unit === 'd') {
    date.setDate(date.getDate() - value);
  } else if (unit === 'h') {
    date.setHours(date.getHours() - value);
  } else {
    return null;
  }

  return date;
}

function parseCSV(content) {
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;
  let i = 0;

  // Skip BOM
  if (content.charCodeAt(0) === 0xFEFF) i = 1;

  while (i < content.length) {
    const char = content[i];
    const nextChar = content[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i += 2;
        continue;
      }
      inQuotes = !inQuotes;
      i++;
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentField);
      currentField = '';
      i++;
    } else if (char === '\n' && !inQuotes) {
      currentRow.push(currentField);
      if (currentRow.length > 1) {  // Skip empty rows
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      i++;
    } else if (char === '\r' && nextChar === '\n' && !inQuotes) {
      currentRow.push(currentField);
      if (currentRow.length > 1) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      i += 2;
    } else if (char === '\r' && !inQuotes) {
      // Mac-style line ending
      i++;
    } else {
      currentField += char;
      i++;
    }
  }

  // Push last row if exists
  if (currentRow.length > 0 || currentField) {
    currentRow.push(currentField);
    if (currentRow.length > 1) {
      rows.push(currentRow);
    }
  }

  return rows;
}

// Check if a post is a reshare (not original content)
function isReshare(text, profileUrl, postProfileUrl) {
  if (!text) return false;

  const textLower = text.toLowerCase();

  // Method 1: Explicit reshare indicators in text
  if (textLower.includes('reposted this') ||
      textLower.includes('shared this') ||
      text.includes('🌻repost and follow') ||
      textLower.includes('repost and follow')) {
    return true;
  }

  // Method 2: Check if post URL matches profile owner URL
  if (postProfileUrl && profileUrl) {
    // Extract username from URLs
    const postUsername = postProfileUrl.split('/in/')[1]?.split('/')[0] || '';
    const ownerUsername = profileUrl.split('/in/')[1]?.split('/')[0] || '';

    if (postUsername && ownerUsername && postUsername !== ownerUsername) {
      return true; // Post is from a different profile (reshare)
    }
  }

  return false;
}

// Process all files
const files = fs.readdirSync(profileDownloads)
  .filter(f => f.startsWith('LI_POSTS_urn_li_fsd_profile_') && f.endsWith('.csv'));

const results = [];

files.forEach(file => {
  const content = fs.readFileSync(path.join(profileDownloads, file), 'utf-8');

  let matchedUrn = null;
  let matchedName = null;

  for (const [urn, name] of Object.entries(urnMappings)) {
    if (file.includes(urn)) {
      matchedUrn = urn;
      matchedName = name;
      break;
    }
  }

  if (!matchedUrn) {
    console.error('No URN match for file:', file);
    return;
  }

  const rows = parseCSV(content);

  // Get profile URL for reshare detection
  const profile = urnToProfile[matchedUrn];
  const profileUrl = profile ? profile.url : '';

  let totalLikes = 0;
  let totalComments = 0;
  let totalShares = 0;
  let week47Posts = 0;
  let resharesExcluded = 0;

  // Skip header row
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];

    // CSV format: permalink,text,numLines,images,videoUrl,documentUrl,likes,comments,shares,liked,fullName,subtitle,profileUrl,publishDate
    if (row.length < 14) continue;

    const publishDate = row[13];
    const postDate = parseRelativeDate(publishDate, downloadDate);

    if (!postDate) continue;

    if (postDate >= week47Start && postDate <= week47End) {
      const text = row[1];
      const postProfileUrl = row[12];

      // Check if this is a reshare
      if (isReshare(text, profileUrl, postProfileUrl)) {
        resharesExcluded++;
        continue; // Skip reshares - don't count their engagement
      }

      // Only count engagement for original posts
      const likes = parseInt(row[6]) || 0;
      const comments = parseInt(row[7]) || 0;
      const shares = parseInt(row[8]) || 0;

      totalLikes += likes;
      totalComments += comments;
      totalShares += shares;
      week47Posts++;
    }
  }

  results.push({
    name: matchedName,
    urn: matchedUrn,
    profile_url: profileUrl,
    week47_posts: week47Posts,
    reshares_excluded: resharesExcluded,
    likes: totalLikes,
    comments: totalComments,
    shares: totalShares,
    total_engagement: totalLikes + totalComments + totalShares
  });
});

results.sort((a, b) => a.name.localeCompare(b.name));

console.log(JSON.stringify(results, null, 2));
