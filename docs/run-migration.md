# Running Database Migration for Follower Tracking

## Step 1: Access Supabase Dashboard

1. Go to https://supabase.com/dashboard
2. Login to your account
3. Select your project: `zzyjzrozmxxzuotlsjnz`

## Step 2: Open SQL Editor

1. Click on "SQL Editor" in the left sidebar
2. Click on "New Query" button

## Step 3: Run Migration Script

1. Open the file: `database/migrations/add_follower_tracking.sql`
2. Copy the entire contents
3. Paste into the Supabase SQL Editor
4. Click "Run" button (or press Ctrl+Enter)

## Step 4: Verify Tables Created

Run this query to verify:

```sql
-- Check if follower_tracking table exists
SELECT * FROM information_schema.tables
WHERE table_name = 'follower_tracking';

-- Check if view was created
SELECT * FROM information_schema.views
WHERE table_name = 'follower_growth_weekly';
```

## Step 5: Test Follower Tracking

After migration, you can test with:

```bash
npm run manual
```

This will process any files and automatically track follower counts.

## Troubleshooting

### Error: "relation follower_tracking does not exist"
- The migration hasn't been run yet
- Follow steps above to run the SQL migration

### Error: "permission denied"
- Make sure you're using an account with admin/owner permissions
- Contact your Supabase project owner

### Need to Undo Migration?
Run this to drop the follower tracking tables:

```sql
-- Drop tables and views (WARNING: This deletes all follower data)
DROP VIEW IF EXISTS follower_growth_weekly;
DROP TABLE IF EXISTS follower_tracking;
DROP FUNCTION IF EXISTS calculate_follower_change();
```

## Alternative: Manual Table Creation (Simplified)

If you prefer a simpler approach without triggers:

```sql
-- Create basic follower tracking table
CREATE TABLE follower_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id TEXT NOT NULL,
  profile_name TEXT NOT NULL,
  follower_count INTEGER NOT NULL DEFAULT 0,
  extraction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(profile_id, extraction_date)
);

-- Add indexes
CREATE INDEX idx_follower_tracking_profile ON follower_tracking(profile_id);
CREATE INDEX idx_follower_tracking_date ON follower_tracking(extraction_date DESC);
```

This creates a basic version without automatic change calculation.
