-- =============================================================================
-- ROSHANI TECHNOLOGIES LMS - COMPLETE SUPABASE DATABASE SCHEMA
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
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'faculty', 'student')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  phone TEXT DEFAULT '',
  organization TEXT DEFAULT '',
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
  course_id TEXT REFERENCES public.roshani_courses(id) ON DELETE CASCADE,
  capacity INTEGER NOT NULL DEFAULT 30,
  timing TEXT NOT NULL DEFAULT 'Morning',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. ENROLMENT REQUESTS
CREATE TABLE IF NOT EXISTS public.roshani_enrolment_requests (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  student_id TEXT NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.roshani_courses(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. STUDY MATERIALS & RESOURCES
CREATE TABLE IF NOT EXISTS public.roshani_study_materials (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  course_id TEXT NOT NULL REFERENCES public.roshani_courses(id) ON DELETE CASCADE,
  file_url TEXT DEFAULT '',
  material_type TEXT NOT NULL DEFAULT 'PDF',
  uploaded_by TEXT REFERENCES public.roshani_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ASSIGNMENTS & SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.roshani_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  course_id TEXT NOT NULL REFERENCES public.roshani_courses(id) ON DELETE CASCADE,
  description TEXT DEFAULT '',
  deadline DATE NOT NULL,
  created_by TEXT REFERENCES public.roshani_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_assignment_submissions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  assignment_id TEXT NOT NULL REFERENCES public.roshani_assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  submission_file TEXT NOT NULL,
  marks_obtained TEXT DEFAULT 'Pending Evaluation',
  feedback TEXT DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. QUIZZES & CERTIFICATES
CREATE TABLE IF NOT EXISTS public.roshani_quizzes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  title TEXT NOT NULL,
  course_id TEXT REFERENCES public.roshani_courses(id) ON DELETE CASCADE,
  duration_minutes INTEGER DEFAULT 30,
  questions JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_certificates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  student_id TEXT NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.roshani_courses(id) ON DELETE CASCADE,
  certificate_code TEXT UNIQUE NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PAYMENTS & REFUNDS
CREATE TABLE IF NOT EXISTS public.roshani_payments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  student_id TEXT NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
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
  posted_by TEXT REFERENCES public.roshani_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roshani_support_tickets (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id TEXT NOT NULL REFERENCES public.roshani_users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.roshani_audit_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  actor_id TEXT REFERENCES public.roshani_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR FAST QUERYING
CREATE INDEX IF NOT EXISTS idx_roshani_users_email ON public.roshani_users(email);
CREATE INDEX IF NOT EXISTS idx_roshani_courses_category ON public.roshani_courses(category);
CREATE INDEX IF NOT EXISTS idx_roshani_submissions_assignment ON public.roshani_assignment_submissions(assignment_id);

-- ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.roshani_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roshani_payments ENABLE ROW LEVEL SECURITY;

-- GRANT SERVICE ROLE PERMISSIONS
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
