# LinkedIn Follower Tracking

## Overview
The DBI LinkedIn Monitor now automatically tracks follower counts for all 11 monitored profiles on a weekly basis. This allows you to monitor growth trends and measure the impact of LinkedIn activities.

## Features

### Automatic Extraction
- Follower count is automatically extracted from LinkedIn profiles during data collection
- Stored in the JSON output file along with post data
- Example: `"follower_count": 7576`

### Historical Tracking
- Weekly snapshots of follower counts stored in database
- Automatic calculation of week-over-week changes
- Growth percentage tracking

### Database Tables

#### `follower_tracking` Table
Stores individual follower count records:
- `profile_id`: Profile identifier (e.g., "rasmus-c-beck-201454138")
- `profile_name`: Full name (e.g., "Rasmus C. Beck")
- `follower_count`: Current follower count
- `follower_change`: Automatic calculation of change from previous week
- `week_number`: ISO week number (1-53)
- `extraction_date`: Date of extraction
- Unique constraint: One record per profile per day

#### `follower_growth_weekly` View
Aggregated view showing:
- Current follower count
- Previous week's count
- Growth percentage
- Week-over-week trends

### Automatic Change Calculation
The database automatically calculates follower changes using a PostgreSQL trigger:
```sql
CREATE TRIGGER trigger_calculate_follower_change
  BEFORE INSERT ON follower_tracking
  FOR EACH ROW
  EXECUTE FUNCTION calculate_follower_change();
```

## Current Follower Counts (as of 2025-10-13)

| Profile | Current Followers | Previous (Config) | Growth |
|---------|------------------|-------------------|--------|
| Rasmus C. Beck | 7,576 | 7,559 | +17 |
| Marc Oliver Hänig | 3,498 | - | - |
| Niklas Becker | 2,014 | - | - |
| Joyce Juppien | 907 | - | - |
| Sabine Rottmann | 1,096 | - | - |
| Jan Tiemann | 1,695 | - | - |
| Dominik Bartz | 1,057 | - | - |
| Börje Wichert | 1,682 | - | - |
| Klaus Wulfert | 428 | - | - |
| Claudia Beckmann | 342 | - | - |
| Tatenda Kondo | 222 | - | - |

## Usage

### Extract Data with Follower Count
```bash
# Using Chrome DevTools automation
node scripts/extract-via-chrome.js "https://www.linkedin.com/in/rasmus-c-beck-201454138/" "Rasmus C. Beck"
```

### Process Extracted Files
```bash
# Automatically processes follower counts
npm run manual
```

### Query Follower History
Using the Supabase client:
```javascript
const supabase = new SupabaseClient();

// Get follower history for a profile (last 90 days)
const history = await supabase.getFollowerHistory('rasmus-c-beck-201454138', 90);

// Get weekly growth for all profiles
const growth = await supabase.getWeeklyFollowerGrowth();
```

## Data Flow

1. **Extraction**: LinkedIn profile scraped → follower count captured
2. **Storage**: Saved to JSON file in `profile_downloads/`
3. **Processing**: File processor reads follower count from JSON
4. **Upload**:
   - Post data → `linkedin_posts` table
   - Metrics → `linkedin_metrics` table (includes follower count)
   - Follower tracking → `follower_tracking` table
5. **Calculation**: Database trigger calculates change from previous week
6. **Dashboard**: Weekly growth visible in analytics

## Migration

To add follower tracking to your existing Supabase database:

```bash
# Run the migration SQL script
psql -h your-supabase-host -U postgres -d your-database -f database/migrations/add_follower_tracking.sql
```

Or manually execute the SQL via Supabase dashboard:
- Go to SQL Editor
- Open `database/migrations/add_follower_tracking.sql`
- Execute the script

## Benefits

### Weekly Reports
- Track which profiles are growing fastest
- Identify successful content strategies
- Measure ROI of LinkedIn activities

### Trend Analysis
- Spot growth patterns
- Correlate follower growth with post engagement
- Identify optimal posting times/frequencies

### Team Performance
- Compare growth across all 11 profiles
- Set growth targets and track progress
- Recognize top performers

## Example Queries

### Current Followers by Profile
```sql
SELECT
  profile_name,
  follower_count,
  extraction_date
FROM follower_tracking
WHERE extraction_date = CURRENT_DATE
ORDER BY follower_count DESC;
```

### Weekly Growth Leaders
```sql
SELECT
  profile_name,
  follower_count,
  follower_change,
  growth_percentage
FROM follower_growth_weekly
WHERE extraction_date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY growth_percentage DESC;
```

### 12-Week Trend
```sql
SELECT
  profile_name,
  week_number,
  follower_count,
  follower_change
FROM follower_tracking
WHERE extraction_date >= CURRENT_DATE - INTERVAL '12 weeks'
ORDER BY profile_name, extraction_date;
```

## Automation

Follower counts are automatically tracked every Monday at 9 AM (Germany time) when the scheduled extraction runs:

1. Reminder email sent to socials@duisburg.business
2. LinkedIn data extracted for all 11 profiles
3. Follower counts automatically captured
4. Database updated with new counts
5. Weekly changes calculated
6. Dashboard shows latest trends

## Notes

- Follower counts are extracted directly from LinkedIn profile pages
- Data is only as accurate as what LinkedIn displays publicly
- Weekly tracking allows for trend analysis without overwhelming the database
- Historical data is preserved indefinitely (unless cleanup is run)
- Config file stores "expected" follower counts as baseline for validation
