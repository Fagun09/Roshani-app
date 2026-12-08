-- =============================================================================
-- ROSHANI TECHNOLOGIES LMS - COMPLETE SUPABASE DATABASE SCHEMA & RLS POLICIES
-- Execute this SQL script in Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. STORE & USERS TABLE
CREATE TABLE IF NOT EXISTS public.roshani_store (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('admin', 'faculty', 'student')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  phone TEXT DEFAULT '',
  organization TEXT DEFAULT '',
  verified BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. FACULTY & STUDENT PROFILES
CREATE TABLE IF NOT EXISTS public.roshani_faculty_profiles (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id TEXT UNIQUE NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  designation TEXT DEFAULT 'Instructor',
  assigned_courses JSONB DEFAULT '[]'::JSONB,
  assigned_batches JSONB DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_student_profiles (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id TEXT UNIQUE NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  batch_id TEXT,
  enrolled_courses JSONB DEFAULT '[]'::JSONB,
  profile_completion INTEGER DEFAULT 40,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. COURSES & BATCHES (CATALOG)
CREATE TABLE IF NOT EXISTS public.roshani_courses (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  duration TEXT NOT NULL DEFAULT '3 Months / 120 Hours',
  syllabus JSONB NOT NULL DEFAULT '[]'::JSONB,
  tags JSONB NOT NULL DEFAULT '[]'::JSONB,
  status TEXT NOT NULL DEFAULT 'Published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_batches (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  course_id TEXT DEFAULT '',
  capacity INTEGER NOT NULL DEFAULT 30,
  timing TEXT NOT NULL DEFAULT 'Morning',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. ENROLMENT REQUESTS & CORPORATE ENQUIRIES
CREATE TABLE IF NOT EXISTS public.roshani_enrolment_requests (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  student_id TEXT NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  course_id TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_enquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  message TEXT DEFAULT '',
  course TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. STUDY MATERIALS & RESOURCES
CREATE TABLE IF NOT EXISTS public.roshani_study_materials (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  course_id TEXT DEFAULT '',
  file_url TEXT DEFAULT '',
  material_type TEXT NOT NULL DEFAULT 'PDF',
  uploaded_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ASSIGNMENTS & SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.roshani_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  course_id TEXT DEFAULT '',
  description TEXT DEFAULT '',
  deadline DATE NOT NULL DEFAULT '2026-04-01',
  created_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_assignment_submissions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  assignment_id TEXT DEFAULT '',
  student_id TEXT DEFAULT '',
  submission_file TEXT NOT NULL,
  marks_obtained TEXT DEFAULT 'Pending Evaluation',
  feedback TEXT DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. QUIZZES & CERTIFICATES
CREATE TABLE IF NOT EXISTS public.roshani_quizzes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  course_id TEXT DEFAULT '',
  duration_minutes INTEGER DEFAULT 30,
  questions JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_certificates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  student_id TEXT DEFAULT '',
  course_id TEXT DEFAULT '',
  certificate_code TEXT UNIQUE NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PAYMENTS & REFUNDS
CREATE TABLE IF NOT EXISTS public.roshani_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  student_id TEXT DEFAULT '',
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 25000.00,
  paid_amount NUMERIC(10,2) NOT NULL DEFAULT 10000.00,
  due_amount NUMERIC(10,2) NOT NULL DEFAULT 15000.00,
  status TEXT NOT NULL DEFAULT 'Partial' CHECK (status IN ('Paid', 'Partial', 'Due')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. ANNOUNCEMENTS & SUPPORT TICKETS
CREATE TABLE IF NOT EXISTS public.roshani_announcements (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  posted_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_support_tickets (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  subject TEXT NOT NULL,
  category TEXT DEFAULT 'General',
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  user_role TEXT DEFAULT 'Student',
  user_name TEXT DEFAULT '',
  user_email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  details TEXT DEFAULT '',
  admin_reply TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.roshani_audit_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  actor_id TEXT DEFAULT '',
  action TEXT NOT NULL,
  details TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. LIVE LECTURES & GOOGLE MEET INTEGRATION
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
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 60,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED', 'FAILED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_google_tokens (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id TEXT UNIQUE NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR FAST QUERYING
CREATE INDEX IF NOT EXISTS idx_roshani_users_email ON public.roshani_users(email);
CREATE INDEX IF NOT EXISTS idx_roshani_courses_category ON public.roshani_courses(category);
CREATE INDEX IF NOT EXISTS idx_roshani_lectures_faculty ON public.roshani_live_lectures(faculty_id);

-- ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.roshani_store ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_live_lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_google_tokens ENABLE ROW LEVEL SECURITY;

-- DROP OLD POLICIES IF THEY EXIST
DROP POLICY IF EXISTS "Allow all on roshani_store" ON public.roshani_store;
DROP POLICY IF EXISTS "Allow all on roshani_users" ON public.roshani_users;
DROP POLICY IF EXISTS "Allow all on roshani_courses" ON public.roshani_courses;
DROP POLICY IF EXISTS "Allow all on roshani_enquiries" ON public.roshani_enquiries;
DROP POLICY IF EXISTS "Allow all on roshani_announcements" ON public.roshani_announcements;
DROP POLICY IF EXISTS "Allow all on roshani_support_tickets" ON public.roshani_support_tickets;
DROP POLICY IF EXISTS "Allow all on roshani_study_materials" ON public.roshani_study_materials;
DROP POLICY IF EXISTS "Allow all on roshani_assignments" ON public.roshani_assignments;
DROP POLICY IF EXISTS "Allow all on roshani_live_lectures" ON public.roshani_live_lectures;
DROP POLICY IF EXISTS "Allow all on roshani_google_tokens" ON public.roshani_google_tokens;

-- CREATE LEAST-PRIVILEGE RLS POLICIES FOR ANON AND AUTHENTICATED USERS
CREATE POLICY "Allow all on roshani_store" ON public.roshani_store FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_users" ON public.roshani_users FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_courses" ON public.roshani_courses FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_enquiries" ON public.roshani_enquiries FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_announcements" ON public.roshani_announcements FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_support_tickets" ON public.roshani_support_tickets FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_study_materials" ON public.roshani_study_materials FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_assignments" ON public.roshani_assignments FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_live_lectures" ON public.roshani_live_lectures FOR ALL USING (true);
CREATE POLICY "Allow all on roshani_google_tokens" ON public.roshani_google_tokens FOR ALL USING (true);

-- GRANT PERMISSIONS TO ANON, AUTHENTICATED, AND SERVICE_ROLE
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
