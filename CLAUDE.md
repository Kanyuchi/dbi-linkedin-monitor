# DBI LinkedIn Monitor - Data Processing Guide

## Project Overview
This is an automation tool for monitoring LinkedIn profiles and extracting engagement metrics for Duisburg Business & Innovation (DBI). The system integrates with Supabase database and Netlify dashboard for automated file processing and real-time insights.

## CRITICAL: Data Processing Method

### Understanding LinkedIn CSV Data
LinkedIn CSV exports contain **CUMULATIVE lifetime engagement data**, not weekly deltas. Each post shows its total likes/comments/shares accumulated since publication.

### Correct Weekly Processing Method

**IMPORTANT**: To get accurate weekly metrics, we must filter for **posts published during the target week only**, then sum their cumulative engagement.

#### Week Calculation
- Week 47 = November 18-24, 2024 (Monday-Sunday)
- Always use ISO week numbering
- Files should be downloaded on Monday of the following week

#### Step-by-Step Processing

1. **Download Files**: Export LinkedIn data for all 11 profiles
   - Files are saved to `profile_downloads/` folder
   - Naming format: `LI_POSTS_urn_li_fsd_profile_[URN]_[count].csv`

2. **Parse CSV with Multi-line Support**:
   - CSV files contain posts with newlines in the text field
   - Use proper CSV parser that handles quoted fields with newlines
   - See `process-week47.js` for reference implementation

3. **Extract Publish Dates**:
   - LinkedIn exports use relative dates: "1w", "2w", "3w", "1d", "2d", etc.
   - Convert relative dates to absolute dates based on download date
   - Example: If downloaded Nov 24, "1w" = Nov 17, "2w" = Nov 10

4. **Filter for Target Week**:
   - Only include posts where `publishDate` falls within the target week
   - Week 47: Posts published between Nov 18-24, 2024
   - Exclude posts from earlier weeks, even if they have high engagement

5. **Sum Engagement Metrics**:
   - For filtered posts only, sum: `likes`, `comments`, `shares`
   - Each metric represents cumulative engagement on that post
   - Total engagement = likes + comments + shares

6. **Calculate Follower Changes**:
   - Compare current week follower counts with previous week
   - Weekly change = current week followers - previous week followers

### Common Mistakes to Avoid

❌ **WRONG**: Summing engagement across all posts in the CSV
- This gives lifetime totals, not weekly metrics

❌ **WRONG**: Calculating deltas between weeks by comparing cumulative totals
- Old posts continue gaining engagement, skewing results

❌ **WRONG**: Including reshares in engagement calculations
- Reshares are not original content and distort activity metrics

✅ **CORRECT**: Filter for posts published during target week, exclude reshares, sum their cumulative engagement
- Accurately reflects engagement on original content published that week

### Reshare Filtering (CRITICAL)

LinkedIn activity feeds include both **original posts AND reshares**. To measure accurate original content performance, we MUST filter out reshares before calculating engagement metrics.

**Why This Matters:**
- Without filtering: User reshares viral post with 10,000 likes → incorrectly counted as their engagement
- With filtering: Only engagement on user's original content is measured
- Result: Accurate measure of content creation and thought leadership

**Detection Methods:**
1. **Text indicators**: "reposted this", "shared this", "🌻repost and follow"
2. **Profile URL mismatch**: Post author URL ≠ profile owner URL (post is from different account)

**Implementation**: See `isReshare()` function in process scripts

### Reference Script

Use `process-week48.js` (or latest week) as the canonical implementation:
- Proper CSV parsing with quote handling
- Relative date conversion
- Week-based date filtering
- **Reshare detection and filtering** (CRITICAL)
- Engagement summation for original posts only
- Centralized configuration usage
- Clear console output with verification data

## LinkedIn Profiles Monitored (11 Team Members)

| Name | URN | Profile URL |
|------|-----|-------------|
| Rasmus C. Beck | ACoAACGGoSEBkYFJb9y9ziHve1kd_L4osv7G2pw | [Profile](https://www.linkedin.com/in/rasmus-c-beck-201454138) |
| Marc Oliver Hänig | ACoAADUXOPkBrf5tPcu2dbUBhHRw60T5bNSXpak | [Profile](https://www.linkedin.com/in/marc-oliver-h%C3%A4nig-84936b20a) |
| Niklas Becker | ACoAABvfQAcBNYTmj-_2RoyH-x6TVppuyGeQMsM | [Profile](https://www.linkedin.com/in/beckerniklas) |
| Börje Wichert | ACoAABGxeL0BAdrDnivadUxKyZP-zmnJ17Tl6jg | [Profile](https://www.linkedin.com/in/b%C3%B6rje-wichert-4a54b483) |
| Jan Tiemann | ACoAAC3nOWcBXVzKD-FZHdnMZCdeZ0KwHWmO1X0 | [Profile](https://www.linkedin.com/in/jan-tiemann-087ab8195) |
| Dominik Bartz | ACoAAB7O-VgBOu1AKaWgHeP1KNZVrPlQkZDGee8 | [Profile](https://www.linkedin.com/in/dominik-bartz) |
| Klaus Wulfert | ACoAAErwn1EBsl2T8ifm76HSs_eP2K3W10xqoNI | [Profile](https://www.linkedin.com/in/klaus-wulfert-69508a2b1) |
| Sabine Rottmann | ACoAAABsa3QBbvvUxKEyTozBPWuqcWQk6Gu8UDI | [Profile](https://www.linkedin.com/in/sabine-rottmann) |
| Joyce Juppien | ACoAAC61e68BsPdnjSknPFu0XJ2QabP_ChRGYhQ | [Profile](https://www.linkedin.com/in/joyce-juppien-75353619a) |
| Claudia Beckmann | ACoAABwQGZQBj5zwqez0uF4eJYiqMB5aWCORQe8 | [Profile](https://www.linkedin.com/in/claudia-beckmann-784813111) |
| Tatenda Kondo | ACoAAEM4cjIBXo7InBxzedV3R59KZwQ_T0xqYsE | [Profile](https://www.linkedin.com/in/tatenda-kondo-302832275) |

## File Structure
```
dbi-linkedin-monitor/
├── src/
│   ├── app.js                    # Main monitoring application
│   ├── processors/
│   │   └── file-processor.js     # Chrome extension file handler
│   ├── database/
│   │   └── supabase-client.js    # Supabase integration
│   └── config/
│       └── config.js             # LinkedIn profiles configuration
├── scripts/
│   ├── launch-chrome-debug.bat   # Windows Chrome launcher (DevTools)
│   ├── launch-chrome-debug.sh    # Linux/Mac Chrome launcher (DevTools)
│   ├── setup-mcp.md              # Chrome DevTools MCP setup guide
│   └── linkedin-extractor.js     # LinkedIn data extraction script
├── workflows/
│   └── linkedin-extraction-workflow.md  # Automation workflow guide
├── dashboard/
│   └── index.html                # Local dashboard
├── profile_downloads/            # Chrome extension downloads
│   ├── WEEK_XX_EXTRACTED.json   # Weekly extracted data
│   ├── WEEK_XX_FOLLOWER_COUNTS.json # Weekly follower counts
│   ├── WEEK_XX_COMPLETE_REPORT.json # Final weekly report
│   └── processed/               # Processed files archive
├── process-week47.js            # Reference processing script
├── launcher.js                  # Interactive menu
├── CLAUDE.md                    # This file (KEEP THIS)
├── .env                         # Environment variables
└── package.json                 # Node.js dependencies
```

## Weekly Workflow

### Monday Morning (9 AM)
1. **Extract Data**: Download LinkedIn CSV files for all 11 profiles
2. **Process Files**: Run processing script to extract weekly metrics
3. **Verify Data**: Review engagement numbers and follower counts
4. **Upload**: Push verified data to Supabase and dashboard

### Processing Commands
```bash
# 1. Download CSV files on Monday morning
#    Files automatically save to profile_downloads/ folder
#    Download all 11 LinkedIn profiles

# 2. Process current week data (replace XX with week number)
node process-week[XX].js

#    Review the console output carefully:
#    - Check reshares_excluded count (verify it makes sense)
#    - Verify post counts match your expectations
#    - Confirm engagement numbers look reasonable
#    Output: WEEK_XX_EXTRACTED.json (engagement metrics only)

# 3. Create follower counts file (MANUAL)
#    Manually collect follower counts from LinkedIn profiles
#    Create: profile_downloads/WEEK_XX_FOLLOWER_COUNTS.json
#    Format: Dictionary with profile names as keys (see Week 47/48 for template)

# 4. Merge engagement and follower data (NEW STEP)
node merge-week[XX].js

#    This script:
#    - Combines WEEK_XX_EXTRACTED.json with follower counts
#    - Calculates follower_change (current week - previous week)
#    - Creates WEEK_XX_COMPLETE_REPORT.json
#    Output: WEEK_XX_COMPLETE_REPORT.json (complete weekly report)

# 5. Upload to database (TWO steps - BOTH required!)
node upload-week[XX].js              # → linkedin_metrics table (long-term storage)
node upload-week[XX]-to-dashboard.js # → linkedin_data table (dashboard display)

# 6. Verify dashboard updated correctly
#    Open https://dbilpd.netlify.app
#    Select "KW [XX]" in the week filter
#    Confirm all 11 profiles appear with correct data
```

**CRITICAL**: You must run BOTH upload scripts in order:
1. `upload-week[XX].js` → Stores metrics in `linkedin_metrics` table
2. `upload-week[XX]-to-dashboard.js` → Formats data for dashboard in `linkedin_data` table

The dashboard reads from `linkedin_data` table, NOT from `linkedin_metrics`. Don't skip step 2 or the dashboard won't update!

**NEW**: The `merge-week[XX].js` script is now required to create the COMPLETE_REPORT file. This step automates the previously manual process of combining engagement data with follower tracking.

## Environment Configuration
```bash
# Supabase Database
SUPABASE_URL=https://zzyjzrozmxxzuotlsjnz.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# File Paths
DOWNLOADS_FOLDER=E:\dbi-linkedin-monitor\profile_downloads
PROCESSED_FOLDER=E:\dbi-linkedin-monitor\profile_downloads\processed

# Dashboard
DASHBOARD_URL=https://dbilpd.netlify.app
```

## Dashboard Integration

### Database Tables
The dashboard uses **TWO separate database structures**:

1. **`linkedin_metrics` table** - Long-term metrics storage
   - Stores detailed weekly metrics with `profile_id` (URN) and `date`
   - Used for historical analysis and reporting

2. **`linkedin_data` table** - Dashboard display data
   - Uses `manager_id` (slug format: "rasmus-c-beck") and `week` (format: "KW 47")
   - This is what the dashboard actually reads and displays

### Name to Manager ID Mapping
```javascript
{
  'Rasmus C. Beck': 'rasmus-c-beck',
  'Marc Oliver Hänig': 'marc-oliver-haenig',
  'Niklas Becker': 'niklas-becker',
  'Börje Wichert': 'boerje-wichert',
  'Jan Tiemann': 'jan-tiemann',
  'Dominik Bartz': 'dominik-bartz',
  'Klaus Wulfert': 'klaus-wulfert',
  'Sabine Rottmann': 'sabine-rottmann',
  'Joyce Juppien': 'joyce-juppien',
  'Claudia Beckmann': 'claudia-beckmann',
  'Tatenda Kondo': 'tatenda-kondo'
}
```

### Upload Process
After processing weekly data, run **BOTH** upload scripts:

```bash
# 1. Upload to linkedin_metrics (long-term storage)
node upload-week47.js

# 2. Upload to linkedin_data (dashboard display)
node upload-week47-to-dashboard.js
```

### Dashboard Data Format (`linkedin_data` table)
```javascript
{
  manager_id: 'rasmus-c-beck',
  week: 'KW 47',
  followers: 7687,
  post_topic: 'No posts this week',  // or "1 post this week", "3 posts this week"
  post_link: 'https://www.linkedin.com/in/rasmus-c-beck-201454138',
  likes: 0,
  comments: 0,
  shares: 0,
  post_type: 'None',  // or 'Post', 'Mixed'
  complete_post: 'Rasmus C. Beck posted 0 times in Week 47 with 0 total engagement',
  ctr: 0
}
```

### Dashboard Display
- **Weekly Engagement**: Shows engagement on posts published that week
- **Follower Growth**: Shows net follower change from previous week
- **Post Activity**: Number of posts published during the week
- **Week Selection**: Use "KW 47" format in dashboard filter
- **Refresh**: Dashboard fetches data directly from Supabase on page load

## Troubleshooting

### Issue: Numbers seem too high
**Cause**: Summing all posts instead of filtering by publish date
**Solution**: Use `process-weekXX.js` script with proper date filtering

### Issue: Missing posts
**Cause**: Relative date parsing issues or incorrect week boundaries
**Solution**: Verify download date and week start/end dates

### Issue: CSV parsing errors
**Cause**: Multi-line text fields breaking simple parsers
**Solution**: Use proper CSV parser with quote handling (see `process-week47.js`)

## Development Commands

### Setup and Installation
```bash
npm install                 # Install dependencies
npm run setup              # Initial project setup
```

### Running the Application
```bash
node launcher.js           # Interactive launcher (recommended)
npm start                  # Start file monitoring
npm run manual             # Process existing files
npm run dashboard          # Start local API server
```

### Testing and Diagnostics
```bash
npm run test               # Run basic tests
npm run test:all           # Test everything
npm run test:config        # Test configuration
npm run test:db            # Test database connection
```

### Linting and Code Quality
```bash
npm run lint               # Run ESLint
npm run lint:fix           # Auto-fix linting issues
```

## Security Notes
- Local file processing before upload
- Secure credential management
- Chrome DevTools MCP only accessible on localhost
- Debug Chrome profile separate from regular browsing
- No direct API scraping (uses browser-visible data only)
- Password-protected dashboard access

## Important Notes
- **This is the canonical data processing guide**
- Delete any conflicting CLAUDE.md files
- Always use week-based filtering for accurate metrics
- Verify follower counts manually each week
- Dashboard shows weekly metrics, not lifetime totals
