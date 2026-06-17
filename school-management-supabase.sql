-- ============================================================
-- SCHOOL MANAGEMENT SYSTEM - SUPABASE DATABASE SCHEMA
-- Run this in: Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  role TEXT CHECK (role IN ('admin','teacher','parent','student')) NOT NULL DEFAULT 'parent',
  address TEXT,
  profile_image TEXT,
  is_super_admin BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CLASSES TABLE
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  grade TEXT NOT NULL,
  section TEXT DEFAULT 'A',
  teacher_id UUID REFERENCES public.profiles(id),
  capacity INT DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TEACHERS TABLE
CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  employee_id TEXT UNIQUE,
  qualification TEXT,
  subject TEXT,
  joining_date DATE,
  salary DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ADMINS TABLE
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  employee_id TEXT UNIQUE,
  designation TEXT DEFAULT 'Administrator',
  department TEXT,
  joining_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PARENTS TABLE
CREATE TABLE IF NOT EXISTS public.parents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  occupation TEXT,
  cnic TEXT UNIQUE,
  emergency_contact TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. STUDENTS TABLE
CREATE TABLE IF NOT EXISTS public.students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  roll_number TEXT,
  admission_number TEXT UNIQUE,
  link_code TEXT UNIQUE,
  class_id UUID REFERENCES public.classes(id),
  parent_id UUID,
  date_of_birth DATE,
  gender TEXT,
  blood_group TEXT,
  admission_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. FEE STRUCTURES TABLE
CREATE TABLE IF NOT EXISTS public.fee_structures (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID REFERENCES public.classes(id),
  fee_type TEXT CHECK (fee_type IN ('monthly','admission','annual','exam','transport','other')) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  due_date INT DEFAULT 10,
  late_fee_per_day DECIMAL(8,2) DEFAULT 0,
  academic_year TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. FEE INVOICES TABLE
CREATE TABLE IF NOT EXISTS public.fee_invoices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number TEXT UNIQUE,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  fee_structure_id UUID REFERENCES public.fee_structures(id),
  fee_type TEXT,
  amount DECIMAL(10,2) NOT NULL,
  late_fee DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  month TEXT,
  academic_year TEXT,
  is_paid BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES public.fee_invoices(id) NOT NULL,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('cash','bank_transfer')) NOT NULL DEFAULT 'cash',
  transaction_id TEXT UNIQUE,
  status TEXT CHECK (status IN ('pending','completed','failed','refunded')) DEFAULT 'completed',
  paid_at TIMESTAMPTZ,
  receipt_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. ATTENDANCE TABLE
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  class_id UUID REFERENCES public.classes(id),
  date DATE NOT NULL,
  status TEXT CHECK (status IN ('present','absent','late','leave')) NOT NULL,
  marked_by UUID REFERENCES public.profiles(id),
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. MARKS TABLE
CREATE TABLE IF NOT EXISTS public.marks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  class_id UUID REFERENCES public.classes(id),
  subject TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  total_marks INT NOT NULL,
  obtained_marks INT NOT NULL,
  grade TEXT,
  remarks TEXT,
  exam_date DATE,
  teacher_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. SCHOOL SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.school_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_name TEXT DEFAULT 'My School',
  tagline TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  logo_url TEXT,
  academic_year TEXT,
  admin_permissions JSONB DEFAULT '{"show_users":true,"show_students":true,"show_teachers":true,"show_fee_management":true,"show_settings":true}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. STUDENT FEE OVERRIDES TABLE
CREATE TABLE IF NOT EXISTS public.student_fee_overrides (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) NOT NULL,
  fee_type TEXT CHECK (fee_type IN ('monthly','admission','annual','exam','transport','other')) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  academic_year TEXT NOT NULL,
  reason TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES public.profiles(id) NOT NULL,
  receiver_id UUID REFERENCES public.profiles(id) NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. HOMEWORK TABLE
CREATE TABLE IF NOT EXISTS public.homework (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID REFERENCES public.profiles(id) NOT NULL,
  class_id UUID REFERENCES public.classes(id),
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. TIMETABLE TABLE
CREATE TABLE IF NOT EXISTS public.timetable (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID REFERENCES public.classes(id),
  day_of_week INT CHECK (day_of_week BETWEEN 1 AND 5),
  period INT CHECK (period BETWEEN 1 AND 6),
  subject TEXT NOT NULL,
  teacher_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_id, day_of_week, period)
);

-- AUTO-CREATE PROFILE ON USER SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'parent')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_fee_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;

-- SEED DATA
INSERT INTO public.classes (name, grade, section) VALUES
  ('Nursery', 'Nursery', 'A'), ('KG', 'KG', 'A'), ('Prep', 'Prep', 'A'),
  ('Class 1', '1', 'A'), ('Class 2', '2', 'A'), ('Class 3', '3', 'A'),
  ('Class 4', '4', 'A'), ('Class 5', '5', 'A'), ('Class 6', '6', 'A'),
  ('Class 7', '7', 'A'), ('Class 8', '8', 'A'), ('Class 9', '9', 'A'),
  ('Class 10 (Matric)', '10', 'A')
ON CONFLICT DO NOTHING;

INSERT INTO public.school_settings (school_name)
VALUES ('My School')
ON CONFLICT DO NOTHING;
