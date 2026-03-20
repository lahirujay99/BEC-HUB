-- Migration: Fix RBAC RLS Policies for Project Scoping and Laborer Self-Service
-- Created: 2026-03-21T02:01:22+05:30

SET client_min_messages = WARNING;

DO $$ 
DECLARE
  pol_record RECORD;
BEGIN
  -- Drop existing policies on targeted tables to prevent conflits and "USING (true)" overrides
  FOR pol_record IN 
    SELECT schemaname, tablename, policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename IN (
        'daily_logs', 'daily_material_usage', 'inventory', 'inventory_transactions', 
        'weather_evidence', 'daily_equipment', 'daily_labour', 'daily_visitors',
        'salary_advances', 'payment_records', 'attendance_records', 'leave_requests', 
        'daily_dpr_documents', 'projects'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol_record.policyname, pol_record.schemaname, pol_record.tablename);
  END LOOP;
END $$;

-------------------------------------------------------------------------------
-- 1. UNIVERSAL / SELF-SERVICE POLICIES (Laborers & All Users)
-------------------------------------------------------------------------------

-- 1a. Attendance Records
CREATE POLICY "Users can view own attendance" ON public.attendance_records FOR SELECT TO authenticated USING (employee_id = auth.uid());
-- 1b. Payment Records
CREATE POLICY "Users can view own payments" ON public.payment_records FOR SELECT TO authenticated USING (employee_id = auth.uid());
-- 1c. Salary Advances
CREATE POLICY "Users can view own advances" ON public.salary_advances FOR SELECT TO authenticated USING (user_id = auth.uid());
-- 1d. Leave Requests
CREATE POLICY "Users can view own leave requests" ON public.leave_requests FOR SELECT TO authenticated USING (employee_id = auth.uid());

-------------------------------------------------------------------------------
-- 2. PROJECT VIEWING (Global)
-------------------------------------------------------------------------------
-- Everyone authenticated can SEE projects to power the dropdowns, etc.
CREATE POLICY "Authenticated users can view projects" ON public.projects FOR SELECT TO authenticated USING (true);

-- Only super_admin can create projects
CREATE POLICY "Admin can create projects" ON public.projects FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'));

-- Only super_admin can delete/update projects
CREATE POLICY "Only super_admin can manage projects" ON public.projects FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'));

-------------------------------------------------------------------------------
-- 3. PROJECT-SCOPED READ & WRITE POLICIES
-------------------------------------------------------------------------------

-- Helper: We create policies directly without sub-functions to keep it simple and performant in RLS.
-- Pattern applied to:
-- read: super_admin, executive (all) OR assigned user (editor/auditor)
-- write: super_admin (all) OR assigned editor (editor)

-- 3a. daily_logs
CREATE POLICY "Project-scoped read for daily_logs" ON public.daily_logs FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = daily_logs.project_id AND is_active = true)
);

CREATE POLICY "Project-scoped write for daily_logs" ON public.daily_logs FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = daily_logs.project_id AND is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = daily_logs.project_id AND is_active = true))
);

-- 3b. daily_equipment
CREATE POLICY "Project-scoped read for daily_equipment" ON public.daily_equipment FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_equipment.log_id AND a.employee_id = auth.uid() AND a.is_active = true)
);

CREATE POLICY "Project-scoped write for daily_equipment" ON public.daily_equipment FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_equipment.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_equipment.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
);

-- 3c. daily_labour
CREATE POLICY "Project-scoped read for daily_labour" ON public.daily_labour FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_labour.log_id AND a.employee_id = auth.uid() AND a.is_active = true)
);

CREATE POLICY "Project-scoped write for daily_labour" ON public.daily_labour FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_labour.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_labour.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
);


-- 3d. daily_visitors
CREATE POLICY "Project-scoped read for daily_visitors" ON public.daily_visitors FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_visitors.log_id AND a.employee_id = auth.uid() AND a.is_active = true)
);

CREATE POLICY "Project-scoped write for daily_visitors" ON public.daily_visitors FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_visitors.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_visitors.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
);

-- 3e. daily_material_usage
CREATE POLICY "Project-scoped read for daily_material_usage" ON public.daily_material_usage FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_material_usage.log_id AND a.employee_id = auth.uid() AND a.is_active = true)
);

CREATE POLICY "Project-scoped write for daily_material_usage" ON public.daily_material_usage FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_material_usage.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_material_usage.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
);

-- 3f. weather_evidence
CREATE POLICY "Project-scoped read for weather_evidence" ON public.weather_evidence FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = weather_evidence.log_id AND a.employee_id = auth.uid() AND a.is_active = true)
);

CREATE POLICY "Project-scoped write for weather_evidence" ON public.weather_evidence FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = weather_evidence.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = weather_evidence.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
);

-- 3g. inventory
CREATE POLICY "Project-scoped read for inventory" ON public.inventory FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = inventory.project_id AND is_active = true)
);

CREATE POLICY "Project-scoped write for inventory" ON public.inventory FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = inventory.project_id AND is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = inventory.project_id AND is_active = true))
);

-- 3h. inventory_transactions
CREATE POLICY "Project-scoped read for inventory_transactions" ON public.inventory_transactions FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = inventory_transactions.project_id AND is_active = true)
);

CREATE POLICY "Project-scoped write for inventory_transactions" ON public.inventory_transactions FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = inventory_transactions.project_id AND is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM employee_project_assignments WHERE employee_id = auth.uid() AND project_id = inventory_transactions.project_id AND is_active = true))
);

-- 3i. daily_dpr_documents
CREATE POLICY "Project-scoped read for daily_dpr_documents" ON public.daily_dpr_documents FOR SELECT TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_dpr_documents.log_id AND a.employee_id = auth.uid() AND a.is_active = true)
);

CREATE POLICY "Project-scoped write for daily_dpr_documents" ON public.daily_dpr_documents FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_dpr_documents.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND EXISTS (SELECT 1 FROM daily_logs l JOIN employee_project_assignments a ON l.project_id = a.project_id WHERE l.id = daily_dpr_documents.log_id AND a.employee_id = auth.uid() AND a.is_active = true))
);

-------------------------------------------------------------------------------
-- 4. HR RECORDS - PROJECT-SCOPED FOR EDITORS
-------------------------------------------------------------------------------
-- For HR records, super_admins and executives see all. Editors only see records
-- for employees assigned to their projects. Laborers see their own (via 1a-1d).

-- 4a. salary_advances
CREATE POLICY "HR access to salary_advances" ON public.salary_advances FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = salary_advances.user_id
     ))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = salary_advances.user_id
     ))
);

-- 4b. payment_records
CREATE POLICY "HR access to payment_records" ON public.payment_records FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = payment_records.employee_id
     ))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = payment_records.employee_id
     ))
);

-- 4c. attendance_records
CREATE POLICY "HR access to attendance_records" ON public.attendance_records FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = attendance_records.employee_id
     ))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = attendance_records.employee_id
     ))
);

-- 4d. leave_requests
CREATE POLICY "HR access to leave_requests" ON public.leave_requests FOR ALL TO authenticated
USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('super_admin', 'executive')) OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = leave_requests.employee_id
     ))
)
WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'editor') AND 
     EXISTS (
        SELECT 1 FROM employee_project_assignments editor_assign 
        JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
        WHERE editor_assign.employee_id = auth.uid() AND emp_assign.employee_id = leave_requests.employee_id
     ))
);

-------------------------------------------------------------------------------
-- 5. NOTIFICATION TRIGGER FIXES (Only notify assigned editors)
-------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_daily_log_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE 
  u_id UUID;
BEGIN
  -- Notify super admins, executives, and actively assigned editors
  FOR u_id IN 
    SELECT p.id FROM profiles p
    WHERE p.role IN ('super_admin', 'executive')
       OR (p.role = 'editor' AND EXISTS (
           SELECT 1 FROM employee_project_assignments epa
           WHERE epa.employee_id = p.id
             AND epa.project_id = NEW.project_id
             AND epa.is_active = true
       ))
  LOOP
    IF u_id != NEW.created_by THEN
      INSERT INTO notifications (profile_id, title, message, entity_type, entity_id, link_url)
      VALUES (u_id, 'New Daily Log Created', 'A new daily log has been created for project ' || (SELECT name FROM projects WHERE id = NEW.project_id), 'daily_log', NEW.project_id, '/dashboard/projects/' || NEW.project_id || '/logs');
    END IF;
  END LOOP;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_project_created()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE 
  u_id UUID;
BEGIN
  FOR u_id IN SELECT id FROM profiles WHERE role IN ('super_admin', 'executive')
  LOOP
    INSERT INTO notifications (profile_id, title, message, entity_type, entity_id, link_url)
    VALUES (u_id, 'New Project Created', 'A new project has been added: ' || NEW.name, 'project', NEW.id, '/dashboard/projects/' || NEW.id);
  END LOOP;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_leave_request_created()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE 
  u_id UUID;
BEGIN
  FOR u_id IN 
    SELECT p.id FROM profiles p
    WHERE p.role IN ('super_admin', 'executive')
       OR (p.role = 'editor' AND EXISTS (
           SELECT 1 FROM employee_project_assignments editor_assign 
           JOIN employee_project_assignments emp_assign ON editor_assign.project_id = emp_assign.project_id
           WHERE editor_assign.employee_id = p.id 
             AND emp_assign.employee_id = NEW.employee_id
       ))
  LOOP
    IF u_id != NEW.employee_id THEN
      INSERT INTO notifications (profile_id, title, message, entity_type, entity_id, link_url)
      VALUES (u_id, 'New Leave Request', 'A new leave request has been submitted by ' || (SELECT full_name FROM profiles WHERE id = NEW.employee_id), 'leave_request', null, '/dashboard/hr/leave');
    END IF;
  END LOOP;
  RETURN NEW;
END;
$function$;
