# Phase 1: Unified Weekly Processing - Quick Start Guide

## What's New?

The workflow has been streamlined from **6 manual steps** down to **1 command** with automatic validation and error handling.

### Before (Old Workflow)
```bash
# 6 separate steps - easy to forget one!
1. Download CSVs manually
2. node process-week50.js
3. Manually collect follower counts → create JSON file
4. node merge-week50.js
5. node upload-week50.js
6. node upload-week50-to-dashboard.js
7. Manually verify dashboard
8. Manually archive files
```

### After (New Workflow)
```bash
# Just ONE command!
npm run process-week -- --week 51

# Or with full path:
node scripts/process-week-unified.js --week 51
```

---

## Features

✅ **All-in-one processing** - Extract, merge, validate, upload, archive
✅ **Built-in data validation** - Catches errors before database upload
✅ **Automatic file archiving** - Keeps workspace clean
✅ **Progress indicators** - Clear visual feedback at each step
✅ **Dry-run mode** - Preview changes without committing
✅ **Intelligent prompts** - Reuses existing data when available
✅ **Error recovery** - Detailed error messages with guidance

---

## Usage

### Basic Usage (Interactive)

```bash
npm run process-week
```

The script will prompt you for the week number and guide you through the process.

### Specify Week Number

```bash
npm run process-week -- --week 51
```

### Dry Run (Preview Only)

```bash
npm run process-week -- --week 51 --dry-run
```

This will process everything but skip database upload and archiving. Useful for testing.

### Specify Year (for future years)

```bash
npm run process-week -- --week 1 --year 2025
```

---

## Step-by-Step: Monday Morning Workflow

### 1. Download LinkedIn CSVs (Manual - 5 minutes)
   - Visit each of the 11 LinkedIn profiles
   - Download post CSV files using your Chrome extension
   - Files save automatically to `profile_downloads/`

### 2. Run Unified Processing (1 command - 2 minutes)

```bash
npm run process-week -- --week 51
```

The script will:
- ✅ Find and parse all 11 CSV files
- ✅ Extract posts from the target week only
- ✅ Filter out reshares automatically
- ✅ Calculate engagement metrics
- ✅ Prompt for follower counts (or reuse existing)
- ✅ Merge engagement + follower data
- ✅ Validate data quality (11 checks)
- ✅ Upload to both database tables
- ✅ Update managers table with follower counts
- ✅ Archive processed files to `archive/week-51/`
- ✅ Display final summary with dashboard link

### 3. Verify Dashboard (30 seconds)

Open https://dbilpd.netlify.app and confirm:
- Week 51 appears in the dropdown
- All 11 profiles visible
- Engagement numbers match the summary

**Done!** Total time: ~7-8 minutes (vs 15-20 minutes before)

---

## Data Validation

The unified script includes 7 automatic validation checks:

1. **Data Completeness** - All 11 profiles present, required fields exist
2. **Engagement Metrics** - Reasonable numbers, no negative values
3. **Follower Data** - Unusual changes flagged for review
4. **Manager Mappings** - Dashboard IDs verified
5. **Date Ranges** - Week boundaries correct (Monday-Sunday)
6. **Duplicates** - No duplicate profiles or URNs
7. **Reshare Filtering** - Reshares properly excluded

### Standalone Validation

You can also validate data independently:

```bash
# Validate Week 51 data
npm run validate-week -- 51

# Or specify file path
npm run validate-week -- profile_downloads/WEEK_51_COMPLETE_REPORT.json
```

Exit codes:
- `0` = All checks passed, no warnings
- `1` = Passed with warnings (review recommended)
- `2` = Errors found (fix required)
- `3` = Validation error (file issue, etc.)

---

## Handling Follower Counts

### Option 1: Manual Entry (Current Default)
When you run the unified script, it will prompt:
```
Follower count for Rasmus C. Beck: 7687
Follower count for Marc Oliver Hänig: 3532
...
```

### Option 2: Reuse Existing File
If `WEEK_51_FOLLOWER_COUNTS.json` already exists, the script asks:
```
Use existing file? (Y/n):
```

Press **Y** to skip manual entry.

### Option 3: Pre-create JSON File (Recommended)
Before running the unified script, create:
```
profile_downloads/WEEK_51_FOLLOWER_COUNTS.json
```

Use the Week 50 file as a template:
```json
{
  "Rasmus C. Beck": {
    "followers": 7687,
    "profile_url": "https://www.linkedin.com/in/rasmus-c-beck-201454138/",
    "collected_at": "2024-12-16T09:00:00.000Z"
  },
  ...
}
```

The script will automatically use this file if it exists.

---

## File Organization

### Before Processing
```
profile_downloads/
├── LI_POSTS_urn_li_fsd_profile_ACoAACGGoSEBkYFJb9y9ziHve1kd_L4osv7G2pw_195.csv
├── LI_POSTS_urn_li_fsd_profile_ACoAADUXOPkBrf5tPcu2dbUBhHRw60T5bNSXpak_195.csv
└── ... (11 CSV files total)
```

### After Processing
```
profile_downloads/
├── WEEK_51_EXTRACTED.json         # Engagement metrics
├── WEEK_51_FOLLOWER_COUNTS.json   # Follower data
├── WEEK_51_COMPLETE_REPORT.json   # Final merged report
└── archive/
    └── week-51/                    # Archived files
        ├── WEEK_51_EXTRACTED.json
        ├── WEEK_51_FOLLOWER_COUNTS.json
        ├── WEEK_51_COMPLETE_REPORT.json
        └── LI_POSTS_*.csv (11 files)
```

CSVs are automatically removed from the main folder and archived.

---

## Troubleshooting

### "No CSV files found"
**Cause**: CSVs not downloaded or in wrong folder
**Solution**: Download CSVs to `profile_downloads/` folder

### "Expected 11 profiles, found X"
**Cause**: Missing CSV files for some profiles
**Solution**: Download missing CSVs and re-run

### "No manager_id mapping for [Name]"
**Cause**: Name doesn't match mapping in `src/utils/manager-mapping.js`
**Solution**: Check exact name spelling in CSV vs mapping file

### "Large follower increase (+X)"
**Cause**: Possible viral content or data entry error
**Solution**: Verify follower count is correct, continue if accurate

### "Database upload failed"
**Cause**: Supabase connection issue or schema mismatch
**Solution**: Check `.env` file, verify tables exist in Supabase

---

## Advanced Usage

### Dry Run First (Recommended for New Users)

```bash
# 1. Test processing without database changes
npm run process-week -- --week 51 --dry-run

# 2. Review WEEK_51_COMPLETE_REPORT.json

# 3. If everything looks good, run for real
npm run process-week -- --week 51
```

### Validate Before Upload

```bash
# 1. Process up to merge step (Ctrl+C before upload)
npm run process-week -- --week 51
# (Press Ctrl+C when asked about warnings)

# 2. Validate data
npm run validate-week -- 51

# 3. If validation passes, re-run full upload
npm run process-week -- --week 51
```

---

## What Happens Behind the Scenes?

### Step 1: Extract Engagement (process-week-unified.js:128)
- Reads all CSV files from `profile_downloads/`
- Matches files to profiles using URN mappings
- Parses CSVs with proper quote handling
- Converts relative dates ("1w", "2d") to absolute dates
- Filters posts by week boundaries (Monday-Sunday)
- Detects and excludes reshares (text analysis + URL comparison)
- Sums engagement metrics (likes, comments, shares)
- Saves to `WEEK_XX_EXTRACTED.json`

### Step 2: Collect Followers (process-week-unified.js:332)
- Checks if `WEEK_XX_FOLLOWER_COUNTS.json` exists
- If exists: Prompts to reuse or re-enter
- If not: Prompts manual entry for each profile
- Saves follower counts with timestamp

### Step 3: Merge Data (process-week-unified.js:395)
- Loads current week engagement
- Loads current week follower counts
- Loads previous week follower counts (for calculating change)
- Merges all data per profile
- Calculates follower_change (current - previous)
- Saves to `WEEK_XX_COMPLETE_REPORT.json`

### Step 4: Validate Data (process-week-unified.js:501)
- Runs 7 validation checks
- Flags errors (blocks upload) vs warnings (review)
- Prompts user to continue if warnings found
- Returns true/false to control flow

### Step 5: Upload to Database (process-week-unified.js:616)
- Uploads to `linkedin_metrics` table (long-term storage)
  - Profile-centric: Uses URN as profile_id
  - Stores engagement metrics, follower counts, averages
- Uploads to `linkedin_data` table (dashboard)
  - Manager-centric: Uses manager_id (slug format)
  - Formats data for dashboard display
- Updates `managers` table with latest follower counts
- Handles upserts (update if exists, insert if new)

### Step 6: Archive Files (process-week-unified.js:803)
- Creates `archive/week-XX/` folder
- Copies JSON files (EXTRACTED, FOLLOWER_COUNTS, COMPLETE_REPORT)
- Moves CSV files (deletes from main folder after copying)
- Keeps workspace clean for next week

---

## Comparison: Old vs New

| Aspect | Old Workflow | New Workflow | Improvement |
|--------|-------------|--------------|-------------|
| **Commands** | 6 separate scripts | 1 unified command | 6x simpler |
| **Time** | 15-20 minutes | 7-8 minutes | 50% faster |
| **Error Handling** | Manual checks | 7 automatic validations | Catches errors early |
| **Archiving** | Manual | Automatic | Never forget |
| **Progress Tracking** | Minimal | Color-coded + emojis | Clear visibility |
| **Dry Run** | Not available | Built-in | Safe testing |
| **Follower Collection** | Separate step | Integrated prompt | Streamlined |
| **Database Upload** | 2 scripts | 1 unified upload | No missed tables |

---

## Next Steps (Future Phases)

**Phase 2** (planned):
- ✨ Automated follower extraction using Puppeteer
- 📊 Automated dashboard verification
- 🔍 Anomaly detection with statistical analysis
- 📧 Email notifications on completion

**Phase 3** (future):
- ⏰ Scheduled Monday morning execution (cron)
- 🤖 Automated CSV downloads
- 🔄 Rollback functionality for errors
- 📈 Historical trend analysis

---

## Need Help?

Run the script with no arguments for help:
```bash
npm run process-week
```

Or check the validation tool:
```bash
npm run validate-week
```

For issues, check:
1. `CLAUDE.md` - Detailed data processing methodology
2. `.env` - Supabase credentials configured
3. `src/config/config.js` - 11 profiles present
4. `src/utils/manager-mapping.js` - Name mappings correct

---

## Feedback

This is **Phase 1** of the optimization plan. Feedback welcome!

- What works well?
- What could be improved?
- What features would you like in Phase 2?
