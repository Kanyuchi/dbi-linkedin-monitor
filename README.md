# DBI LinkedIn Monitor

Automated monitoring and analytics tool for LinkedIn profiles of Duisburg Business & Innovation (DBI) team members. This system tracks engagement metrics, follower growth, and content performance across 11 team member profiles.

## Overview

This tool automates the weekly collection and analysis of LinkedIn engagement data for the DBI team. It processes LinkedIn CSV exports, calculates weekly metrics, and uploads data to a Supabase database that powers a real-time dashboard hosted on Netlify.

**Dashboard:** [https://dbilpd.netlify.app](https://dbilpd.netlify.app)

## Features

- **Automated Data Collection**: Process LinkedIn CSV exports for 11 team profiles
- **Weekly Metrics Tracking**: Monitor likes, comments, shares, and follower growth
- **Reshare Filtering**: Accurately distinguish between original content and reshares
- **Database Integration**: Automated uploads to Supabase for real-time dashboard updates
- **Historical Analysis**: Track performance trends over time
- **Validation Tools**: Built-in scripts to verify data accuracy

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- Supabase account with configured database
- LinkedIn account with access to team member profiles

### Installation

```bash
# Clone the repository
git clone https://github.com/Kanyuchi/dbi-linkedin-monitor.git
cd dbi-linkedin-monitor

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your Supabase credentials
```

### Environment Setup

Create a `.env` file with the following variables:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
DOWNLOADS_FOLDER=E:\dbi-linkedin-monitor\profile_downloads
PROCESSED_FOLDER=E:\dbi-linkedin-monitor\profile_downloads\processed
DASHBOARD_URL=https://dbilpd.netlify.app
```

## Weekly Workflow

### Monday Morning Process (9 AM)

#### 1. Download LinkedIn CSV Files
Download LinkedIn activity data for all 11 profiles:
- Navigate to each profile's LinkedIn page
- Export posts data as CSV
- Save files to `profile_downloads/` folder

#### 2. Process Weekly Data
```bash
# Process current week's data (replace XX with week number)
node scripts/weekly/process-weekXX.js

# Review console output:
# - Verify reshares_excluded count
# - Check post counts
# - Confirm engagement numbers
```

#### 3. Create Follower Counts File
Manually collect follower counts from LinkedIn profiles:
```bash
# Create: profile_downloads/WEEK_XX_FOLLOWER_COUNTS.json
# Format: {"Profile Name": follower_count, ...}
```

#### 4. Merge Data
```bash
# Combine engagement data with follower counts
node scripts/weekly/merge-weekXX.js

# Output: WEEK_XX_COMPLETE_REPORT.json
```

#### 5. Upload to Database
```bash
# Upload to linkedin_metrics table (long-term storage)
node scripts/weekly/upload-weekXX.js

# Upload to linkedin_data table (dashboard display)
node scripts/weekly/upload-weekXX-to-dashboard.js
```

#### 6. Verify Dashboard
- Open [https://dbilpd.netlify.app](https://dbilpd.netlify.app)
- Select "KW XX" in the week filter
- Confirm all 11 profiles display correctly

## Project Structure

```
dbi-linkedin-monitor/
├── src/                          # Source code
│   ├── app.js                   # Main application
│   ├── config/                  # Configuration files
│   ├── database/                # Database clients and migrations
│   ├── processors/              # File processing logic
│   └── utils/                   # Utility functions
├── scripts/                      # Utility scripts
│   ├── weekly/                  # Weekly processing scripts
│   │   ├── process-weekXX.js   # Data extraction
│   │   ├── merge-weekXX.js     # Data merging
│   │   └── upload-weekXX.js    # Database uploads
│   ├── utilities/               # Helper scripts
│   │   └── extraction tools    # LinkedIn data extraction
│   ├── archive/                 # Historical one-time scripts
│   ├── setup.js                # Initial setup
│   ├── validate-week-data.js   # Data validation
│   └── launch-chrome-debug.*   # Chrome DevTools launchers
├── docs/                        # Documentation
│   ├── setup-mcp.md            # Chrome DevTools MCP setup
│   ├── run-migration.md        # Database migration guide
│   └── archived-docs/          # Historical documentation
├── dashboard/                   # Local dashboard files
├── workflows/                   # Workflow documentation
├── profile_downloads/           # LinkedIn CSV downloads
│   └── processed/              # Archived processed files
├── weekly_follower_data/        # Weekly follower count files
├── logs/                        # Application logs
├── CLAUDE.md                    # Detailed processing guide
├── launcher.js                  # Interactive menu
├── package.json                 # Dependencies
└── .env                         # Environment variables (not tracked)
```

## Team Profiles Monitored (11 Members)

| Name | Profile URL |
|------|-------------|
| Rasmus C. Beck | [Profile](https://www.linkedin.com/in/rasmus-c-beck-201454138) |
| Marc Oliver Hänig | [Profile](https://www.linkedin.com/in/marc-oliver-h%C3%A4nig-84936b20a) |
| Niklas Becker | [Profile](https://www.linkedin.com/in/beckerniklas) |
| Börje Wichert | [Profile](https://www.linkedin.com/in/b%C3%B6rje-wichert-4a54b483) |
| Jan Tiemann | [Profile](https://www.linkedin.com/in/jan-tiemann-087ab8195) |
| Dominik Bartz | [Profile](https://www.linkedin.com/in/dominik-bartz) |
| Klaus Wulfert | [Profile](https://www.linkedin.com/in/klaus-wulfert-69508a2b1) |
| Sabine Rottmann | [Profile](https://www.linkedin.com/in/sabine-rottmann) |
| Joyce Juppien | [Profile](https://www.linkedin.com/in/joyce-juppien-75353619a) |
| Claudia Beckmann | [Profile](https://www.linkedin.com/in/claudia-beckmann-784813111) |
| Tatenda Kondo | [Profile](https://www.linkedin.com/in/tatenda-kondo-302832275) |

## Data Processing Method

### Critical Understanding

LinkedIn CSV exports contain **cumulative lifetime engagement data**, not weekly deltas. To get accurate weekly metrics, we filter for posts published during the target week only.

### Week Calculation
- ISO week numbering (Week 47 = November 18-24, 2024)
- Files downloaded on Monday of the following week
- Week boundaries: Monday-Sunday

### Reshare Filtering (CRITICAL)

LinkedIn activity feeds include both original posts AND reshares. We filter reshares to measure accurate original content performance:

**Detection Methods:**
1. Text indicators: "reposted this", "shared this", "repost and follow"
2. Profile URL mismatch: Post author URL ≠ profile owner URL

**Why This Matters:**
- Without filtering: User reshares viral post → incorrectly counted as their engagement
- With filtering: Only engagement on user's original content is measured
- Result: Accurate measure of content creation and thought leadership

### Processing Steps

1. Parse CSV with proper multi-line support
2. Convert LinkedIn relative dates ("1w", "2d") to absolute dates
3. Filter for posts published during target week
4. Exclude reshares using detection methods
5. Sum engagement metrics (likes, comments, shares) for filtered posts
6. Calculate follower changes (current week - previous week)

## Available Scripts

```bash
# Main application
node launcher.js              # Interactive menu
npm start                     # Start file monitoring
npm run manual               # Process existing files
npm run dashboard            # Start local API server

# Weekly processing
node scripts/weekly/process-weekXX.js         # Extract weekly data
node scripts/weekly/merge-weekXX.js           # Merge with follower counts
node scripts/weekly/upload-weekXX.js          # Upload to database

# Validation and testing
node scripts/validate-week-data.js            # Validate weekly data
npm test                                      # Run tests
npm run test:db                              # Test database connection

# Code quality
npm run lint                                 # Run ESLint
npm run lint:fix                            # Auto-fix linting issues
```

## Database Schema

### linkedin_metrics table
Long-term storage with detailed weekly metrics
- `profile_id` (URN format)
- `date` (ISO date)
- `likes`, `comments`, `shares`
- `follower_count`, `follower_change`

### linkedin_data table
Dashboard display format
- `manager_id` (slug format: "rasmus-c-beck")
- `week` (format: "KW 47")
- Engagement metrics and post information
- Used by Netlify dashboard

## Troubleshooting

### Numbers seem too high
**Cause**: Summing all posts instead of filtering by publish date
**Solution**: Use proper week filtering in `process-weekXX.js`

### Missing posts
**Cause**: Relative date parsing issues or incorrect week boundaries
**Solution**: Verify download date and week start/end dates

### CSV parsing errors
**Cause**: Multi-line text fields breaking simple parsers
**Solution**: Use proper CSV parser with quote handling

### Dashboard not updating
**Cause**: Only uploaded to `linkedin_metrics`, not `linkedin_data`
**Solution**: Run BOTH upload scripts (`upload-weekXX.js` AND `upload-weekXX-to-dashboard.js`)

## Security

- Local file processing before upload
- Secure credential management via `.env`
- Chrome DevTools MCP only accessible on localhost
- Debug Chrome profile separate from regular browsing
- No direct API scraping (uses browser-visible data only)
- Password-protected dashboard access

## Documentation

- `CLAUDE.md` - Comprehensive data processing guide
- `docs/setup-mcp.md` - Chrome DevTools MCP setup
- `docs/run-migration.md` - Database migration instructions
- `workflows/` - Detailed workflow documentation

## Contributing

This is an internal DBI tool. For questions or improvements, contact the development team.

## License

Internal use only - Duisburg Business & Innovation (DBI)

## Support

For issues or questions:
1. Check `CLAUDE.md` for detailed processing instructions
2. Review `docs/` for setup and configuration guides
3. Contact the DBI development team
