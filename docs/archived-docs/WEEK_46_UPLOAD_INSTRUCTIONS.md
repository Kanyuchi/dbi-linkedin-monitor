# Week 46 Data Upload Instructions

## Summary
Week 46 data has been successfully extracted and is ready for upload to Supabase.

### Week 46 Statistics (Nov 10-16, 2025):
- **Total Profiles**: 11
- **Total Original Posts**: 11
- **Total Followers**: 20,788
- **Total Engagement**: 876 (774 likes, 71 comments, 31 shares)

### Files Generated:
1. `WEEK_46_COMPLETE_REPORT.json` - Complete data (posts + followers)
2. `WEEK_46_FOLLOWER_COUNTS.json` - Follower counts by profile
3. `WEEK_46_CORRECTED_EXTRACTED.json` - Post data only
4. `WEEK_46_FINAL_SUMMARY.json` - Summary statistics
5. `URN_MAPPINGS_VERIFIED.json` - Profile URN mappings

---

## Upload Process

### Option 1: Automatic Upload (RECOMMENDED)

#### Step 1: Set up Supabase Database Schema
1. Go to your Supabase project: https://supabase.com/dashboard
2. Navigate to **SQL Editor**
3. Open the file: `D:\dbi-linkedin-monitor\WEEK_46_SUPABASE_SETUP.sql`
4. Copy the entire SQL content
5. Paste into Supabase SQL Editor
6. Click **Run** to create all tables, indexes, and policies

#### Step 2: Run Upload Script
```bash
cd D:\dbi-linkedin-monitor
node scripts\upload-week-46.js
```

This will automatically upload:
- Profile metrics to `linkedin_metrics` table
- Individual posts to `linkedin_posts` table
- Follower counts to `follower_tracking` table

#### Step 3: Verify Upload
1. Check Supabase Table Editor for data
2. Visit dashboard: https://dbilpd.netlify.app
3. Verify Week 46 data appears correctly

---

### Option 2: Manual Upload via Supabase Dashboard

If the automatic upload fails, you can manually insert data:

#### 1. Create Tables First
Run the SQL setup file as described in Option 1, Step 1.

#### 2. Manual Data Insert
1. Open `WEEK_46_COMPLETE_REPORT.json`
2. Go to Supabase Dashboard → Table Editor
3. For each profile, manually insert:
   - Into `linkedin_metrics`: week metrics
   - Into `linkedin_posts`: individual posts
   - Into `follower_tracking`: follower counts

---

## Troubleshooting

### Issue: "TypeError: fetch failed"
**Solution**: The database tables don't exist yet. Run the SQL setup script first (Option 1, Step 1).

### Issue: "Table does not exist"
**Solution**:
1. Verify you're connected to the correct Supabase project
2. Check `.env` file has correct `SUPABASE_URL` and `SUPABASE_ANON_KEY`
3. Re-run the SQL setup script

### Issue: "Duplicate key value violates unique constraint"
**Solution**: Data already exists for this week. This is normal on re-runs. The script uses `upsert` to update existing records.

---

## Post-Upload Verification

### Check Data in Supabase:
```sql
-- Count records by table
SELECT 'linkedin_posts' as table_name, COUNT(*) as count FROM linkedin_posts
UNION ALL
SELECT 'linkedin_metrics', COUNT(*) FROM linkedin_metrics WHERE week_start = '2025-11-10'
UNION ALL
SELECT 'follower_tracking', COUNT(*) FROM follower_tracking WHERE date = '2025-11-17';

-- View Week 46 metrics summary
SELECT profile_name, total_posts, total_engagement, total_likes, total_comments, total_shares
FROM linkedin_metrics
WHERE week_start = '2025-11-10'
ORDER BY total_engagement DESC;

-- View top posts
SELECT profile_name, LEFT(text, 50) as post_preview, likes, comments, shares, total_engagement
FROM linkedin_posts
WHERE publish_date BETWEEN '2025-11-10' AND '2025-11-16'
ORDER BY total_engagement DESC
LIMIT 10;
```

### Expected Results:
- `linkedin_metrics`: 11 records (one per profile)
- `linkedin_posts`: 11 records (Week 46 original posts)
- `follower_tracking`: 10 records (Tatenda Kondo's profile was inaccessible)

---

## Dashboard Access

After successful upload, view the data at:
- **Dashboard URL**: https://dbilpd.netlify.app
- **Password**: DBI2025!

The dashboard should show:
- Week 46 metrics for all 11 profiles
- Individual post details
- Follower count trends

---

## Data Summary by Profile

| Profile | Followers | Posts | Engagement |
|---------|-----------|-------|------------|
| Rasmus C. Beck | 7,680 | 1 | 217 |
| Marc Oliver Hänig | 3,583 | 1 | 35 |
| Niklas Becker | 2,060 | 0 | 0 |
| Börje Wichert | 1,793 | 4 | 492 |
| Jan Tiemann | 1,719 | 0 | 0 |
| Dominik Bartz | 1,123 | 1 | 56 |
| Sabine Rottmann | 1,101 | 0 | 0 |
| Joyce Juppien | 922 | 1 | 35 |
| Klaus Wulfert | 444 | 1 | 12 |
| Claudia Beckmann | 363 | 2 | 29 |
| Tatenda Kondo | N/A | 0 | 0 |

**Total**: 20,788 followers, 11 posts, 876 engagement

---

## Next Steps

1. ✅ Week 46 data extraction complete
2. ⏭️ Run SQL setup script in Supabase
3. ⏭️ Run upload script
4. ⏭️ Verify data in dashboard
5. ⏭️ Move XLSX files to processed folder

---

## Contact

For issues or questions:
- Check logs in the terminal output
- Review Supabase logs: Dashboard → Database → Logs
- Check application logs: `./logs/automation.log`
