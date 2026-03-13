-- Add daily_log_id FK for reliable transaction cleanup on log deletion
ALTER TABLE inventory_transactions 
  ADD COLUMN IF NOT EXISTS daily_log_id uuid;

ALTER TABLE inventory_transactions
  ADD CONSTRAINT inventory_transactions_daily_log_id_fkey
  FOREIGN KEY (daily_log_id) REFERENCES daily_logs(id)
  ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_inv_tx_daily_log_id 
  ON inventory_transactions(daily_log_id) 
  WHERE daily_log_id IS NOT NULL;
