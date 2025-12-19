# Database Cleanup Plan

## Current State (November 10, 2025)

### Active Tables (KEEP THESE)
| Table | Records | Purpose | Used By |
|-------|---------|---------|---------|
| **managers** | 11 | Master profile list | Netlify dashboard |
| **linkedin_metrics** | 93 | Aggregated weekly metrics | Application, Dashboard |
| **linkedin_data** | 921 | Individual post records | Application |

### Redundant Tables (CONSIDER REMOVING)
| Table | Records | Purpose | Status |
|-------|---------|---------|--------|
| **linkedin_posts** | 7,013 | Legacy posts table | ⚠️ NOT USED - Code uses `linkedin_data` |
| **follower_tracking** | 45 | Legacy follower tracking | ⚠️ Redundant with linkedin_metrics |
| **follower_growth_weekly** | 45 | Weekly follower growth | ⚠️ Can be calculated from linkedin_metrics |
| **profile_master** | N/A | Does not exist | ❌ Already removed |

---

## Issues Found

### 1. Table Redundancy
- **linkedin_posts** (7,013 records) vs **linkedin_data** (921 records)
  - The code uses `linkedin_data` (line 15 in supabase-client.js)
  - `linkedin_posts` appears to be old/legacy data
  - **Recommendation**: Archive and remove linkedin_posts

### 2. Duplicate Follower Tracking
- **follower_tracking** stores follower counts
- **linkedin_metrics** also stores follower counts
- **follower_growth_weekly** duplicates this data
  - **Recommendation**: Consolidate to linkedin_metrics only

### 3. No Foreign Key Conflicts
✅ All manager_ids in linkedin_data exist in managers table
✅ No orphaned records detected

---

## Recommended Actions

### Phase 1: Backup (DO THIS FIRST)
```bash
# Export all tables before making changes
node scripts/backup-database.js
```

### Phase 2: Archive Legacy Data
```sql
-- Export linkedin_posts to CSV/JSON for archive
-- Then drop the table if not needed
DROP TABLE IF EXISTS linkedin_posts;

-- Export follower_tracking to archive
DROP TABLE IF EXISTS follower_tracking;

-- Export follower_growth_weekly to archive
DROP TABLE IF EXISTS follower_growth_weekly;
```

### Phase 3: Keep Only Essential Tables
After cleanup, you'll have:
1. **managers** - 11 profiles (master list)
2. **linkedin_metrics** - Weekly aggregated data
3. **linkedin_data** - Individual post records

---

## Why This Matters

### Current Issues:
1. **Storage waste**: 7,013 unused records in linkedin_posts
2. **Confusion**: Multiple tables serving similar purposes
3. **Maintenance overhead**: More tables = more complexity
4. **Potential bugs**: Code might query wrong table

### Benefits After Cleanup:
✅ Clearer data model
✅ Faster queries (less data to scan)
✅ Easier maintenance
✅ No confusion about which table to use
✅ Lower storage costs on Supabase free tier

---

## Migration Strategy

### Option A: Aggressive Cleanup (Recommended)
```javascript
// 1. Backup everything
// 2. Drop unused tables
// 3. Keep only: managers, linkedin_metrics, linkedin_data
```

### Option B: Conservative Archive
```javascript
// 1. Backup everything
// 2. Rename tables: linkedin_posts → linkedin_posts_archive
// 3. Monitor for 1 week
// 4. Drop if no issues
```

---

## Foreign Key Relationships

```
managers (id) ←──── linkedin_data (manager_id)
                │
                └──── linkedin_metrics (profile_id)
```

**Current State**: ✅ All relationships valid
**After Cleanup**: ✅ Will remain valid

---

## Supabase Free Tier Limits

- **Database size**: 500 MB
- **Current usage**: ~8,128 records across 6 tables
- **After cleanup**: ~1,025 records across 3 tables
- **Savings**: ~87% reduction in record count

---

## Action Items

- [ ] Create backup script
- [ ] Export linkedin_posts to archive
- [ ] Export follower_tracking to archive
- [ ] Export follower_growth_weekly to archive
- [ ] Drop redundant tables
- [ ] Update documentation
- [ ] Test application functionality
- [ ] Verify Netlify dashboard still works

---

## Files to Update After Cleanup

1. `src/database/supabase-client.js` - Already correct ✅
2. `src/test-database.js` - Remove linkedin_posts references
3. `scripts/*` - Update any scripts using old tables
4. `CLAUDE.md` - Update database schema documentation

---

## Emergency Rollback Plan

If something breaks after cleanup:

1. Restore from backup:
   ```bash
   node scripts/restore-database.js --date=2025-11-10
   ```

2. Re-create tables from backup CSVs

3. Contact Supabase support if needed
