const fs = require('fs');
const path = require('path');
const config = require('./src/config/config');
const { urnMappings, urnToProfile } = require('./src/utils/manager-mapping');

const profileDownloads = path.join(__dirname, 'profile_downloads');
const downloadDate = new Date('2024-12-15'); // Sunday, last day of Week 50 (actual download date)
const week50Start = new Date('2024-12-09'); // Monday of week 50
const week50End = new Date('2024-12-15T23:59:59'); // Sunday of week 50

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

console.log('='.repeat(70));
console.log('PROCESSING WEEK 50 DATA');
console.log('='.repeat(70));
console.log(`Week 50: December 9 - December 15, 2024`);
console.log(`Download date: December 15, 2024`);
console.log(`Files found: ${files.length}`);
console.log('');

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
  let week50Posts = 0;
  let resharesExcluded = 0;

  // Skip header row
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];

    // CSV format: permalink,text,numLines,images,videoUrl,documentUrl,likes,comments,shares,liked,fullName,subtitle,profileUrl,publishDate
    if (row.length < 14) continue;

    const publishDate = row[13];
    const postDate = parseRelativeDate(publishDate, downloadDate);

    if (!postDate) continue;

    if (postDate >= week50Start && postDate <= week50End) {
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
      week50Posts++;
    }
  }

  results.push({
    name: matchedName,
    urn: matchedUrn,
    profile_url: profileUrl,
    week50_posts: week50Posts,
    reshares_excluded: resharesExcluded,
    likes: totalLikes,
    comments: totalComments,
    shares: totalShares,
    total_engagement: totalLikes + totalComments + totalShares
  });

  console.log(`✅ ${matchedName.padEnd(25)} ${week50Posts} posts, ${resharesExcluded} reshares excluded, ${totalLikes + totalComments + totalShares} engagement`);
});

results.sort((a, b) => a.name.localeCompare(b.name));

// Calculate team totals
const teamTotals = {
  posts: results.reduce((sum, r) => sum + r.week50_posts, 0),
  likes: results.reduce((sum, r) => sum + r.likes, 0),
  comments: results.reduce((sum, r) => sum + r.comments, 0),
  shares: results.reduce((sum, r) => sum + r.shares, 0),
  total_engagement: results.reduce((sum, r) => sum + r.total_engagement, 0),
  reshares_excluded: results.reduce((sum, r) => sum + r.reshares_excluded, 0)
};

console.log('');
console.log('='.repeat(70));
console.log('WEEK 50 SUMMARY');
console.log('='.repeat(70));
console.log(`Total posts: ${teamTotals.posts}`);
console.log(`Total reshares excluded: ${teamTotals.reshares_excluded}`);
console.log(`Total engagement: ${teamTotals.total_engagement} (${teamTotals.likes}L + ${teamTotals.comments}C + ${teamTotals.shares}S)`);
console.log('');

// Save to file
const outputPath = path.join(profileDownloads, 'WEEK_50_EXTRACTED.json');
fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

console.log(`✅ Data saved to: ${outputPath}`);
console.log('');
console.log('Next steps:');
console.log('1. Review the data above for accuracy');
console.log('2. Run: node merge-week50.js');
console.log('3. Run: node upload-week50.js');
console.log('4. Run: node upload-week50-to-dashboard.js');
console.log('5. Verify dashboard at https://dbilpd.netlify.app');
