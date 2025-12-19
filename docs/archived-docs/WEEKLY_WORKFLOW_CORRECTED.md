# Weekly LinkedIn Data Extraction - Corrected Workflow

## Monday Morning Process (Every Week)

### Timing
- **Execution Day:** Monday at 9:00 AM
- **Data Period:** Previous Monday to Sunday (7 days)
- **Example:** If today is Monday Oct 27 (Week 44), extract data from Oct 20-26 (Week 43)

---

## Step-by-Step Workflow

### 1. Preparation (8:50 AM)

**Start Chrome with Debugging:**
```bash
scripts\launch-chrome-debug.bat
```

**Verify Chrome DevTools is running:**
```bash
curl http://localhost:9222/json/version
```

**Login to LinkedIn:**
- Open the debug Chrome window
- Navigate to https://www.linkedin.com
- Login with DBI account credentials
- Keep browser open

---

### 2. Data Extraction (9:00 AM)

**Run the extraction script:**
```bash
node scripts/extract-week-43-simple.js
```

**What it does:**
- Connects to Chrome via DevTools Protocol
- Navigates to all 11 DBI team member profiles
- Extracts visible posts (recent activity)
- Saves JSON files to `profile_downloads/`
- Captures follower counts for each profile

**Expected output:**
- 11 JSON files (one per profile)
- File naming: `LI_POSTS_{profile-id}_{timestamp}.json`
- Each file contains: profile name, follower count, posts with engagement

**Duration:** ~4-5 minutes (15 seconds between profiles)

---

### 3. Data Processing (9:05 AM)

**Process the extracted files:**
```bash
npm run manual
```

**What happens:**
- Reads all JSON files from `profile_downloads/`
- Identifies profile owners
- Extracts individual posts with engagement metrics
- ⚠️ **CRITICAL:** Tags posts with week number based on post publish date
- Uploads to Supabase `linkedin_data` table
- Tracks follower counts in `follower_tracking` table
- Moves processed files to `profile_downloads/processed/`

**Expected results:**
- Posts inserted into database with correct week tag (KW XX)
- Follower counts tracked with weekly changes
- Files backed up and archived

---

### 4. Week Number Assignment - IMPORTANT!

**Current Issue:**
The file processor tags posts with the CURRENT week number (when processing happens) instead of the week the posts were published.

**How it should work:**
- Post published on Oct 20, 2025 → Tag as "KW 43"
- Post published on Oct 21, 2025 → Tag as "KW 43"
- Processing happens on Oct 27, 2025 (Week 44) → Still tag as "KW 43"

**Week Calculation:**
```javascript
// Posts from Monday Oct 20 - Sunday Oct 26 = Week 43
// Processing on Monday Oct 27 = Week 44
// Tag posts with Week 43, not Week 44!
```

**If posts are tagged incorrectly:**
Run the fix script:
```bash
node scripts/fix-week-43-tags.js
```
(Update script name for current week)

---

### 5. Dashboard Verification (9:10 AM)

**Access the dashboard:**
https://dbilpd.netlify.app

**Verify the data:**
1. Select the current week filter (e.g., "KW 43")
2. Check that follower counts appear for all 11 profiles
3. **Verify posts are visible** (not just follower counts!)
4. Verify engagement metrics (likes, comments, shares) per post
5. Check weekly change indicators (green +X)

**Expected data per profile:**
- Follower count (current)
- Weekly change (+/- X followers)
- 1-3 posts from the previous week
- Engagement metrics per post (likes, comments, shares)

**What success looks like:**
- All 11 profiles show data
- Posts section is populated (not empty)
- Engagement numbers match extracted data
- Week selector shows the correct week

---

## Data Captured Per Week

### Follower Tracking
- Current follower count per profile
- Weekly change (difference from previous week)
- Extraction date timestamp

### Post Data (Per Profile)
- Number of posts published that week (1-3 typically)
- Post text/topic
- Post link (if available)
- Likes count
- Comments count
- Shares count
- Post type (Text, Image, Video, etc.)
- Complete post content

### Aggregated Metrics (Dashboard)
- Total followers across all profiles
- Average engagement rate
- Total posts (all profiles combined)
- Total likes, comments, shares

---

## Week Number Reference

| Week | Date Range | Extraction Date |
|------|------------|-----------------|
| KW 41 | Oct 6-12 | Oct 13 (Mon) |
| KW 42 | Oct 13-19 | Oct 20 (Mon) |
| KW 43 | Oct 20-26 | Oct 27 (Mon) |
| KW 44 | Oct 27-Nov 2 | Nov 3 (Mon) |
| KW 45 | Nov 3-9 | Nov 10 (Mon) |

**Rule:** Extract data on Monday for the previous Monday-Sunday period.

---

## Troubleshooting

### Issue: Posts not appearing in dashboard for current week

**Check 1 - Database:**
```bash
node scripts/verify-today-upload.js
```
Verify posts are in database with correct week tag.

**Check 2 - Week Number:**
```sql
SELECT week, COUNT(*) FROM linkedin_data
WHERE week = 'KW 43'
GROUP BY week;
```

If week number is wrong, run fix script:
```bash
node scripts/fix-week-43-tags.js
```

**Check 3 - Profile Matching:**
Verify profile names in extraction match manager names in database.

### Issue: Only follower counts visible, no posts

**Cause:** Posts were not uploaded or tagged incorrectly.

**Solution:**
1. Check `profile_downloads/processed/` for backup files
2. Verify posts have engagement data (not all zeros)
3. Re-process files with correct week assignment
4. Run database query to verify posts exist

### Issue: Engagement metrics are zero

**Cause:** LinkedIn may not show engagement on activity pages.

**Solution:**
- Extraction from profile pages captures follower counts reliably
- Engagement metrics may need extraction from individual post pages
- Check if posts have any engagement in source JSON files

---

## Files Updated This Week

### Scripts:
- `scripts/linkedin-extractor.js` - Fixed profile name extraction
- `scripts/extract-week-43-simple.js` - Working extraction script
- `scripts/fix-week-43-tags.js` - Week number correction script
- `scripts/verify-today-upload.js` - Data verification script

### Documentation:
- `WEEKLY_WORKFLOW_CORRECTED.md` - This file
- `CLAUDE.md` - Updated project documentation

---

## Next Week Preparation

**Before next Monday (Nov 3):**
1. ✅ Verify Chrome debug launch script works
2. ✅ Test LinkedIn login credentials
3. ✅ Update extraction script for Week 44 date range (if needed)
4. ✅ Ensure Supabase connection is active

**For Week 44 extraction (Nov 3):**
1. Run: `scripts\launch-chrome-debug.bat`
2. Login to LinkedIn
3. Run: `node scripts/extract-week-43-simple.js` (update filename/dates)
4. Process: `npm run manual`
5. Verify: Check dashboard shows KW 44 data with posts
6. If needed: Run week tag fix script

---

## Success Criteria

✅ All 11 profiles extracted
✅ Follower counts tracked with weekly changes
✅ Posts captured with individual engagement metrics
✅ Correct week number assigned (KW XX)
✅ Data visible in dashboard when filtering by week
✅ No "0" posts for current week filter

**Total Time:** ~10-15 minutes from start to dashboard verification

---

*Last Updated: October 27, 2025*
*Week 43 Extraction Completed Successfully*
