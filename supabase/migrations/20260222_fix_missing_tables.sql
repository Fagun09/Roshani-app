-- =============================================================================
-- ROSHANI LMS - SECURE LEAST-PRIVILEGE SUPABASE MIGRATION
-- Project: Roshani LMS (https://supabase.com/dashboard/project/kcfiouejnkqlpqhexyih)
-- Execute this SQL script in Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. CORPORATE ENQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.roshani_enquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  message TEXT DEFAULT '',
  course TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. LIVE LECTURES TABLE
CREATE TABLE IF NOT EXISTS public.roshani_live_lectures (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  course_id TEXT DEFAULT '',
  batch_id TEXT DEFAULT '',
  faculty_id TEXT DEFAULT '',
  faculty_name TEXT DEFAULT '',
  meeting_provider TEXT NOT NULL DEFAULT 'google_meet',
  google_meet_space_name TEXT DEFAULT '',
  meeting_url TEXT NOT NULL,
  scheduled_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  scheduled_end TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 60,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED', 'FAILED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. GOOGLE OAUTH TOKENS TABLE (STRICT BACKEND ONLY)
CREATE TABLE IF NOT EXISTS public.roshani_google_tokens (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id TEXT UNIQUE NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. GENERAL KV STORE TABLE (STRICT BACKEND ONLY)
CREATE TABLE IF NOT EXISTS public.roshani_store (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. INDEXES FOR FAST QUERYING
CREATE INDEX IF NOT EXISTS idx_roshani_enquiries_email ON public.roshani_enquiries(email);
CREATE INDEX IF NOT EXISTS idx_roshani_lectures_faculty ON public.roshani_live_lectures(faculty_id);
CREATE INDEX IF NOT EXISTS idx_roshani_lectures_status ON public.roshani_live_lectures(status);
CREATE INDEX IF NOT EXISTS idx_roshani_tokens_user ON public.roshani_google_tokens(user_id);

-- 6. ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
ALTER TABLE public.roshani_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_live_lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_google_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_store ENABLE ROW LEVEL SECURITY;

-- 7. CLEAN UP OLD UNRESTRICTED POLICIES IF PRESENT
DROP POLICY IF EXISTS "Allow all on roshani_enquiries" ON public.roshani_enquiries;
DROP POLICY IF EXISTS "Allow all on roshani_live_lectures" ON public.roshani_live_lectures;
DROP POLICY IF EXISTS "Allow all on roshani_google_tokens" ON public.roshani_google_tokens;
DROP POLICY IF EXISTS "Allow all on roshani_store" ON public.roshani_store;
DROP POLICY IF EXISTS "Service Role Only Tokens" ON public.roshani_google_tokens;
DROP POLICY IF EXISTS "Service Role Only Store" ON public.roshani_store;
DROP POLICY IF EXISTS "Anon Insert Enquiries" ON public.roshani_enquiries;
DROP POLICY IF EXISTS "Service Role Enquiries" ON public.roshani_enquiries;
DROP POLICY IF EXISTS "Public Read Lectures" ON public.roshani_live_lectures;
DROP POLICY IF EXISTS "Service Role Manage Lectures" ON public.roshani_live_lectures;

-- 8. APPLY LEAST-PRIVILEGE RLS POLICIES

-- A. roshani_google_tokens: ACCESSIBLE ONLY BY BACKEND SERVICE ROLE
CREATE POLICY "Service Role Only Tokens" ON public.roshani_google_tokens
  FOR ALL USING (auth.role() = 'service_role');

-- B. roshani_store: ACCESSIBLE ONLY BY BACKEND SERVICE ROLE
CREATE POLICY "Service Role Only Store" ON public.roshani_store
  FOR ALL USING (auth.role() = 'service_role');

-- C. roshani_enquiries: PUBLIC CAN INSERT ENQUIRIES, ONLY SERVICE ROLE CAN READ/UPDATE/DELETE
CREATE POLICY "Anon Insert Enquiries" ON public.roshani_enquiries
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Service Role Enquiries" ON public.roshani_enquiries
  FOR ALL USING (auth.role() = 'service_role');

-- D. roshani_live_lectures: PUBLIC CAN READ SCHEDULED/LIVE LECTURES, SERVICE ROLE MANAGES CRUD
CREATE POLICY "Public Read Lectures" ON public.roshani_live_lectures
  FOR SELECT USING (status IN ('SCHEDULED', 'LIVE', 'COMPLETED'));

CREATE POLICY "Service Role Manage Lectures" ON public.roshani_live_lectures
  FOR ALL USING (auth.role() = 'service_role');

-- 9. REVOKE UNNECESSARY PUBLIC PRIVILEGES AND GRANT LEAST PRIVILEGE
REVOKE ALL ON public.roshani_google_tokens FROM anon, authenticated;
REVOKE ALL ON public.roshani_store FROM anon, authenticated;
REVOKE ALL ON public.roshani_enquiries FROM anon, authenticated;
REVOKE ALL ON public.roshani_live_lectures FROM anon, authenticated;

-- Grant public INSERT on enquiries
GRANT INSERT ON public.roshani_enquiries TO anon, authenticated;

-- Grant public SELECT on live lectures
GRANT SELECT ON public.roshani_live_lectures TO anon, authenticated;

-- Grant FULL access to service_role (backend server)
GRANT ALL ON public.roshani_google_tokens TO service_role;
GRANT ALL ON public.roshani_store TO service_role;
GRANT ALL ON public.roshani_enquiries TO service_role;
GRANT ALL ON public.roshani_live_lectures TO service_role;

-- 10. REFRESH POSTGREST SCHEMA CACHE
NOTIFY pgrst, 'reload schema';
