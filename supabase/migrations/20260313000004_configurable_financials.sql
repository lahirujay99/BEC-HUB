-- ==============================================================================
-- Configurable Financial Parameters & Cleanup
-- ==============================================================================

-- 1. Add Configurable Rates to Projects
ALTER TABLE projects ADD COLUMN IF NOT EXISTS vat_rate numeric DEFAULT 18;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS retention_rate_per_ipc numeric DEFAULT 10;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS retention_ceiling_pct numeric DEFAULT 5;

-- 2. Add Withholding Tracking to IPCs
ALTER TABLE ipc_headers ADD COLUMN IF NOT EXISTS vat_withheld_amount numeric DEFAULT 0;

-- 3. Cleanup Unused Tables
DROP TABLE IF EXISTS bill_requests;
