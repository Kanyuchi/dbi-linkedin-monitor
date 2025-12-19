-- =====================================================
-- WEEK 46 DATA UPLOAD - SUPABASE SETUP
-- Run this in Supabase SQL Editor before uploading data
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- CREATE TABLES
-- =====================================================

-- LinkedIn Posts Table
CREATE TABLE IF NOT EXISTS linkedin_posts (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL,
    profile_name TEXT NOT NULL,
    profile_url TEXT,
    permalink TEXT,
    text TEXT,
    likes INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    shares INTEGER DEFAULT 0,
    total_engagement INTEGER GENERATED ALWAYS AS (likes + comments + shares) STORED,
    publish_date DATE,
    images TEXT,
    video_url TEXT,
    document_url TEXT,
    num_lines INTEGER DEFAULT 0,
    liked_by_author BOOLEAN DEFAULT FALSE,
    extracted_at TIMESTAMPTZ DEFAULT NOW(),
    source_file TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- LinkedIn Metrics Table
CREATE TABLE IF NOT EXISTS linkedin_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id TEXT NOT NULL,
    profile_name TEXT NOT NULL,
    profile_url TEXT,
    date DATE NOT NULL,
    week_start DATE,
    total_posts INTEGER DEFAULT 0,
    total_likes INTEGER DEFAULT 0,
    total_comments INTEGER DEFAULT 0,
    total_shares INTEGER DEFAULT 0,
    total_engagement INTEGER DEFAULT 0,
    avg_engagement NUMERIC(10,2) DEFAULT 0,
    avg_likes NUMERIC(10,2) DEFAULT 0,
    avg_comments NUMERIC(10,2) DEFAULT 0,
    avg_shares NUMERIC(10,2) DEFAULT 0,
    extracted_at TIMESTAMPTZ DEFAULT NOW(),
    source_file TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(profile_id, date)
);

-- Follower Tracking Table
CREATE TABLE IF NOT EXISTS follower_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id TEXT NOT NULL,
    profile_name TEXT NOT NULL,
    date DATE NOT NULL,
    follower_count INTEGER NOT NULL,
    extracted_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(profile_id, date)
);

-- =====================================================
-- CREATE INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_posts_profile_id ON linkedin_posts(profile_id);
CREATE INDEX IF NOT EXISTS idx_posts_publish_date ON linkedin_posts(publish_date);
CREATE INDEX IF NOT EXISTS idx_posts_total_engagement ON linkedin_posts(total_engagement DESC);
CREATE INDEX IF NOT EXISTS idx_posts_extracted_at ON linkedin_posts(extracted_at);

CREATE INDEX IF NOT EXISTS idx_metrics_profile_id ON linkedin_metrics(profile_id);
CREATE INDEX IF NOT EXISTS idx_metrics_date ON linkedin_metrics(date);
CREATE INDEX IF NOT EXISTS idx_metrics_week_start ON linkedin_metrics(week_start);
CREATE INDEX IF NOT EXISTS idx_metrics_total_engagement ON linkedin_metrics(total_engagement DESC);

CREATE INDEX IF NOT EXISTS idx_followers_profile_id ON follower_tracking(profile_id);
CREATE INDEX IF NOT EXISTS idx_followers_date ON follower_tracking(date);

-- =====================================================
-- CREATE UPDATE TRIGGER
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER IF NOT EXISTS update_posts_updated_at
    BEFORE UPDATE ON linkedin_posts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_metrics_updated_at
    BEFORE UPDATE ON linkedin_metrics
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ENABLE ROW LEVEL SECURITY (Optional - for dashboard access)
-- =====================================================

ALTER TABLE linkedin_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE linkedin_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE follower_tracking ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (adjust as needed)
CREATE POLICY IF NOT EXISTS "Allow all operations on posts"
    ON linkedin_posts FOR ALL USING (true);

CREATE POLICY IF NOT EXISTS "Allow all operations on metrics"
    ON linkedin_metrics FOR ALL USING (true);

CREATE POLICY IF NOT EXISTS "Allow all operations on followers"
    ON follower_tracking FOR ALL USING (true);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check if tables were created successfully
SELECT
    table_name,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_name IN ('linkedin_posts', 'linkedin_metrics', 'follower_tracking')
ORDER BY table_name;

-- =====================================================
-- SETUP COMPLETE
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE '✅ Database schema setup complete!';
    RAISE NOTICE '';
    RAISE NOTICE 'Tables created:';
    RAISE NOTICE '  - linkedin_posts';
    RAISE NOTICE '  - linkedin_metrics';
    RAISE NOTICE '  - follower_tracking';
    RAISE NOTICE '';
    RAISE NOTICE 'Next step: Run the upload script';
    RAISE NOTICE '  node scripts/upload-week-46.js';
END;
$$;
