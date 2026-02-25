-- =====================================================================
-- CONSOLIDATED MIGRATION: User Management Enterprise Upgrade
-- Run this ONCE in Supabase SQL Editor
-- All statements are idempotent (safe to re-run)
-- =====================================================================

-- ===================
-- SECTION 1: Executive Role
-- ===================

-- Add 'executive' to the user_role enum
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'executive'
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
  ) THEN
    ALTER TYPE user_role ADD VALUE 'executive';
  END IF;
END
$$;

-- ===================
-- SECTION 2: Harden Profiles Table
-- ===================

-- Fix the broken toggleUserStatus action
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Add employee detail columns
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS nic_number text,
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
  ADD COLUMN IF NOT EXISTS date_joined date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS employment_type text DEFAULT 'permanent';

-- Add check constraint for employment_type (only if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'profiles_employment_type_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_employment_type_check
      CHECK (employment_type IN ('permanent', 'contract', 'casual', 'intern'));
  END IF;
END
$$;

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- ===================
-- SECTION 3: Departments
-- ===================

CREATE TABLE IF NOT EXISTS public.departments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE,
  parent_id uuid,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT departments_pkey PRIMARY KEY (id),
  CONSTRAINT departments_parent_id_fkey
    FOREIGN KEY (parent_id) REFERENCES public.departments(id) ON DELETE SET NULL
);

-- Seed defaults for a construction company
INSERT INTO public.departments (name, code) VALUES
  ('Engineering', 'ENG'),
  ('Operations', 'OPS'),
  ('Finance & Administration', 'FIN'),
  ('Procurement', 'PROC'),
  ('Quality Assurance', 'QA'),
  ('Health, Safety & Environment', 'HSE')
ON CONFLICT (code) DO NOTHING;

-- ===================
-- SECTION 4: Designations
-- ===================

CREATE TABLE IF NOT EXISTS public.designations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  level text,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT designations_pkey PRIMARY KEY (id)
);

INSERT INTO public.designations (title, level) VALUES
  ('Project Manager', 'Senior'),
  ('Site Engineer', 'Mid'),
  ('Quantity Surveyor', 'Mid'),
  ('Safety Officer', 'Mid'),
  ('Foreman', 'Junior'),
  ('Mason', 'Junior'),
  ('General Laborer', 'Junior'),
  ('Office Administrator', 'Mid'),
  ('Accountant', 'Mid'),
  ('Driver', 'Junior')
ON CONFLICT DO NOTHING;

-- Link profiles to departments & designations
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS department_id uuid,
  ADD COLUMN IF NOT EXISTS designation_id uuid;

-- Add foreign keys only if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'profiles_department_id_fkey'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_department_id_fkey
      FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'profiles_designation_id_fkey'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_designation_id_fkey
      FOREIGN KEY (designation_id) REFERENCES public.designations(id) ON DELETE SET NULL;
  END IF;
END
$$;

-- ===================
-- SECTION 5: Admin Audit Logs
-- ===================

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  performed_by uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  changes jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_audit_logs_pkey PRIMARY KEY (id),
  CONSTRAINT admin_audit_logs_performed_by_fkey
    FOREIGN KEY (performed_by) REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON public.admin_audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_performed_by
  ON public.admin_audit_logs(performed_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.admin_audit_logs(created_at DESC);

-- ===================
-- SECTION 6: Employee-Project Assignments
-- ===================

CREATE TABLE IF NOT EXISTS public.employee_project_assignments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  project_id uuid NOT NULL,
  role_on_project text,
  assigned_from date NOT NULL DEFAULT CURRENT_DATE,
  assigned_until date,
  is_active boolean NOT NULL DEFAULT true,
  assigned_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT employee_project_assignments_pkey PRIMARY KEY (id),
  CONSTRAINT epa_employee_fkey
    FOREIGN KEY (employee_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT epa_project_fkey
    FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE,
  CONSTRAINT epa_assigned_by_fkey
    FOREIGN KEY (assigned_by) REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- ===================
-- SECTION 7: Payment Records
-- ===================

CREATE TABLE IF NOT EXISTS public.payment_records (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  project_id uuid,
  amount numeric NOT NULL,
  payment_type text NOT NULL DEFAULT 'salary'
    CHECK (payment_type IN ('salary', 'bonus', 'reimbursement', 'overtime', 'other')),
  payment_method text DEFAULT 'cash'
    CHECK (payment_method IN ('cash', 'bank_transfer', 'cheque', 'other')),
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  reference_no text,
  description text,
  notes text,
  recorded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_records_pkey PRIMARY KEY (id),
  CONSTRAINT pr_employee_fkey
    FOREIGN KEY (employee_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT pr_project_fkey
    FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL,
  CONSTRAINT pr_recorded_by_fkey
    FOREIGN KEY (recorded_by) REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_records_employee
  ON public.payment_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_date
  ON public.payment_records(payment_date DESC);

-- Enhance existing salary_advances table
ALTER TABLE public.salary_advances
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS project_id uuid,
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'cash',
  ADD COLUMN IF NOT EXISTS advance_date date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS is_recovered boolean DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'salary_advances_project_id_fkey'
  ) THEN
    ALTER TABLE public.salary_advances
      ADD CONSTRAINT salary_advances_project_id_fkey
      FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_name = 'salary_advances_status_check'
  ) THEN
    ALTER TABLE public.salary_advances
      ADD CONSTRAINT salary_advances_status_check
      CHECK (status IN ('pending', 'approved', 'rejected', 'paid'));
  END IF;
END
$$;

-- ===================
-- SECTION 8: Attendance Records
-- ===================

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  project_id uuid,
  attendance_date date NOT NULL,
  clock_in time,
  clock_out time,
  hours_worked numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'present'
    CHECK (status IN ('present', 'absent', 'half_day', 'late', 'holiday', 'leave')),
  overtime_hours numeric DEFAULT 0,
  remarks text,
  recorded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT attendance_records_pkey PRIMARY KEY (id),
  CONSTRAINT attendance_employee_fkey
    FOREIGN KEY (employee_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT attendance_project_fkey
    FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL,
  CONSTRAINT attendance_recorded_by_fkey
    FOREIGN KEY (recorded_by) REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT attendance_unique_day UNIQUE (employee_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_date
  ON public.attendance_records(attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_employee
  ON public.attendance_records(employee_id);

-- ===================
-- SECTION 9: Leave Management
-- ===================

CREATE TABLE IF NOT EXISTS public.leave_types (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  default_days_per_year integer NOT NULL DEFAULT 14,
  is_paid boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  color text DEFAULT '#6366f1',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT leave_types_pkey PRIMARY KEY (id)
);

INSERT INTO public.leave_types (name, default_days_per_year, is_paid, color) VALUES
  ('Annual Leave', 14, true, '#6366f1'),
  ('Sick Leave', 7, true, '#ef4444'),
  ('Casual Leave', 7, true, '#f59e0b'),
  ('Maternity Leave', 84, true, '#ec4899'),
  ('No-Pay Leave', 0, false, '#94a3b8')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.leave_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  leave_type_id uuid NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  total_days integer NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  approved_by uuid,
  approved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT leave_requests_pkey PRIMARY KEY (id),
  CONSTRAINT leave_employee_fkey
    FOREIGN KEY (employee_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT leave_type_fkey
    FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id),
  CONSTRAINT leave_approved_by_fkey
    FOREIGN KEY (approved_by) REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- ===================
-- SECTION 10: Row Level Security
-- ===================

-- Departments
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view active departments') THEN
    CREATE POLICY "Anyone can view active departments" ON public.departments FOR SELECT USING (is_active = true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage departments') THEN
    CREATE POLICY "Editors can manage departments" ON public.departments FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
END $$;

-- Designations
ALTER TABLE public.designations ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view active designations') THEN
    CREATE POLICY "Anyone can view active designations" ON public.designations FOR SELECT USING (is_active = true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage designations') THEN
    CREATE POLICY "Editors can manage designations" ON public.designations FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
END $$;

-- Audit Logs
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can view audit logs') THEN
    CREATE POLICY "Editors can view audit logs" ON public.admin_audit_logs FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
END $$;

-- Employee Project Assignments
ALTER TABLE public.employee_project_assignments ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage assignments') THEN
    CREATE POLICY "Editors can manage assignments" ON public.employee_project_assignments FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
END $$;

-- Payment Records
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage payments') THEN
    CREATE POLICY "Editors can manage payments" ON public.payment_records FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
END $$;

-- Attendance Records
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage attendance') THEN
    CREATE POLICY "Editors can manage attendance" ON public.attendance_records FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
END $$;

-- Leave types & requests
ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view leave types') THEN
    CREATE POLICY "Anyone can view leave types" ON public.leave_types FOR SELECT USING (is_active = true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage leave types') THEN
    CREATE POLICY "Editors can manage leave types" ON public.leave_types FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Editors can manage leave requests') THEN
    CREATE POLICY "Editors can manage leave requests" ON public.leave_requests FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'editor'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Employees can view own leave requests') THEN
    CREATE POLICY "Employees can view own leave requests" ON public.leave_requests FOR SELECT USING (employee_id = auth.uid());
  END IF;
END $$;

-- Executive role: read-only access (CEO pattern)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Executives can view payments') THEN
    CREATE POLICY "Executives can view payments" ON public.payment_records FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'executive'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Executives can view attendance') THEN
    CREATE POLICY "Executives can view attendance" ON public.attendance_records FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'executive'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Executives can view leave requests') THEN
    CREATE POLICY "Executives can view leave requests" ON public.leave_requests FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'executive'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Executives can view assignments') THEN
    CREATE POLICY "Executives can view assignments" ON public.employee_project_assignments FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'executive'));
  END IF;
END $$;
