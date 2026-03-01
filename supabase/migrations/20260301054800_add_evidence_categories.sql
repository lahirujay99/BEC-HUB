-- Add missing standard and custom document categories
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'drawing';
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'correspondence';
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'site_instruction';
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'submittal';
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'quality_report';
ALTER TYPE project_doc_category ADD VALUE IF NOT EXISTS 'progress_report';
