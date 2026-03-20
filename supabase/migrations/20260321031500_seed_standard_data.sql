-- ==============================================================================
-- BEC-HUB: Initial Data Seed (Standard Construction Industry Defaults)
-- Run via: Supabase Dashboard -> SQL Editor OR `supabase db push`
-- ==============================================================================

-- 1. Departments
INSERT INTO departments (name, description) VALUES
  ('Administration', 'General administrative and office management'),
  ('Engineering', 'Core engineering and technical design'),
  ('Procurement', 'Purchasing, negotiations, and supply chain'),
  ('Finance & Accounts', 'Financial management, payroll, and accounting'),
  ('Human Resources', 'Recruitment, welfare, and HR operations'),
  ('Site Operations', 'Field execution and direct site management'),
  ('Quality Assurance', 'QA/QC inspections and standards compliance'),
  ('Health, Safety & Environment (HSE)', 'Site safety and environmental controls'),
  ('Planning & Scheduling', 'Project programming and progress tracking'),
  ('Equipment & Machinery', 'Plant department and fleet maintenance');

-- 2. Designations
-- Levels correspond roughly to seniority: 1 (Highest) to 8 (Entry)
INSERT INTO designations (title, level, sort_order) VALUES
  ('Managing Director', 1, 1),
  ('General Manager', 2, 2),
  ('Project Manager', 3, 3),
  ('Site Engineer', 4, 4),
  ('Assistant Engineer', 5, 5),
  ('Quantity Surveyor', 4, 6),
  ('Foreman', 6, 7),
  ('Technical Officer', 5, 8),
  ('Safety Officer', 5, 9),
  ('Storekeeper', 6, 10),
  ('Machine Operator', 7, 11),
  ('Mason', 7, 12),
  ('Carpenter', 7, 13),
  ('Labourer', 8, 14),
  ('Driver', 7, 15),
  ('Office Assistant', 8, 16),
  ('Accountant', 5, 17);

-- 3. Leave Types (Sri Lankan Construction Standard Defaults)
-- Note: 5 base types already exist from initial migration.
-- Adding 2 additional types only.
INSERT INTO leave_types (name, default_days_per_year, is_paid, is_active, color) VALUES
  ('Duty Leave', 0, true, true, '#3b82f6'),
  ('Lieu Leave', 0, true, true, '#8b5cf6');
