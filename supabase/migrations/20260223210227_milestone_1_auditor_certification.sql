-- 1. Safely add 'auditor' to User Roles
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'auditor';

-- 2. Safely add 'ipc_bill' and 'ssr' to Document Categories
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'ipc_bill';
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'ssr';

-- 3. Upgrade project_docs for the Lifecycle (Submitted -> Certified -> Rejected)
ALTER TABLE public.project_docs 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'submitted' CHECK (status IN ('submitted', 'certified', 'rejected')),
ADD COLUMN IF NOT EXISTS certified_file_url text,
ADD COLUMN IF NOT EXISTS certified_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS certified_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS status_notes text;

-- 4. Create the Project Permissions Table (The "Auditor Guest List")
CREATE TABLE IF NOT EXISTS public.project_permissions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  granted_by uuid REFERENCES auth.users(id), 
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(project_id, user_id)
);

-- 5. Establish RLS Security for the Guest List
ALTER TABLE public.project_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only Editors assign project access" 
ON public.project_permissions FOR ALL TO authenticated
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'editor')
WITH CHECK ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'editor');

CREATE POLICY "Auditors can see their own permissions"
ON public.project_permissions FOR SELECT TO authenticated
USING (user_id = auth.uid());
