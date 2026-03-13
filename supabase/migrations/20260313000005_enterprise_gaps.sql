-- ==============================================================================
-- Enterprise Gap Fixes: Soft Deletes, Idempotency, Optimistic Locking
-- ==============================================================================

-- 1. Soft Deletes (P2)
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE ipc_headers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE variation_ledger ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- 2. Idempotency Guards (P2)
ALTER TABLE ipc_headers ADD COLUMN IF NOT EXISTS idempotency_key UUID UNIQUE;
ALTER TABLE material_issue_notes ADD COLUMN IF NOT EXISTS idempotency_key UUID UNIQUE;

-- 3. Optimistic Locking (P2)
ALTER TABLE ipc_headers ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1 NOT NULL;
ALTER TABLE contract_boq_nodes ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1 NOT NULL;

-- 4. RLS Policy Export (Documentation Helper)
-- To export active RLS policies for version control, run this query:
-- 
-- SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check 
-- FROM pg_policies 
-- WHERE schemaname = 'public' 
-- ORDER BY tablename, policyname;

-- 5. Update fn_bulk_receive_stock to support idempotency keys
CREATE OR REPLACE FUNCTION fn_bulk_receive_stock(
  p_project_id uuid,
  p_header jsonb,
  p_items jsonb[],
  p_performed_by uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_min_id uuid;
  v_min_number text;
  v_item jsonb;
  v_min_line_id uuid;
  v_current_stock numeric;
  v_new_stock numeric;
  v_unit_rate numeric;
BEGIN
  -- Check Idempotency Key first if provided
  IF p_header->>'idempotency_key' IS NOT NULL AND p_header->>'idempotency_key' != '' THEN
    SELECT id, min_number INTO v_min_id, v_min_number
    FROM material_issue_notes
    WHERE idempotency_key = (p_header->>'idempotency_key')::uuid;

    IF FOUND THEN
      -- Already processed, return success silently to prevent double-processing
      RETURN jsonb_build_object('success', true, 'min_id', v_min_id, 'duplicate', true);
    END IF;
  END IF;

  -- 1. Insert Header
  INSERT INTO material_issue_notes (
    project_id, min_number, store_name, requesting_site, cost_code, 
    issue_date, vehicle_no, name_of_person, purpose, grand_total, 
    evidence_url, notes, status, created_by, idempotency_key
  ) VALUES (
    p_project_id, p_header->>'min_number', p_header->>'store_name', p_header->>'requesting_site', p_header->>'cost_code',
    (p_header->>'issue_date')::date, p_header->>'vehicle_no', p_header->>'name_of_person', p_header->>'purpose', (p_header->>'grand_total')::numeric,
    p_header->>'evidence_url', p_header->>'notes', 'received', p_performed_by,
    NULLIF(p_header->>'idempotency_key', '')::uuid
  ) RETURNING id, min_number INTO v_min_id, v_min_number;

  -- 2. Loop over lines and process each atomically
  FOREACH v_item IN ARRAY p_items
  LOOP
    -- Calculate derived values
    v_unit_rate := COALESCE((v_item->>'unit_rate')::numeric, 0);
    
    -- Insert line item
    INSERT INTO min_line_items (
      min_id, inventory_id, sl_no, item_code, item_description,
      unit, quantity_issued, quantity_received, unit_rate, total_value
    ) VALUES (
      v_min_id, (v_item->>'inventory_id')::uuid, (v_item->>'sl_no')::integer, v_item->>'item_code', v_item->>'item_description',
      v_item->>'unit', (v_item->>'quantity_issued')::numeric, (v_item->>'quantity_received')::numeric, v_unit_rate, (v_item->>'total_value')::numeric
    ) RETURNING id INTO v_min_line_id;

    -- Update inventory stock
    IF v_item->>'inventory_id' IS NOT NULL THEN
      SELECT quantity_in_stock INTO v_current_stock 
      FROM inventory WHERE id = (v_item->>'inventory_id')::uuid FOR UPDATE;

      IF FOUND THEN
        v_new_stock := COALESCE(v_current_stock, 0) + COALESCE((v_item->>'quantity_received')::numeric, 0);
        
        UPDATE inventory 
        SET quantity_in_stock = v_new_stock,
            last_unit_rate = CASE WHEN v_unit_rate > 0 THEN v_unit_rate ELSE last_unit_rate END
        WHERE id = (v_item->>'inventory_id')::uuid;

        -- Create inventory transaction
        INSERT INTO inventory_transactions (
          project_id, inventory_id, type, quantity, reference_number,
          reason, performed_by, vehicle_no, min_number, min_id, unit_rate, line_total
        ) VALUES (
          p_project_id, (v_item->>'inventory_id')::uuid, 'RECEIVE', (v_item->>'quantity_received')::numeric, v_min_number,
          'GRN Receipt', p_performed_by, p_header->>'vehicle_no', v_min_number, v_min_id, v_unit_rate, (v_item->>'total_value')::numeric
        );
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'min_id', v_min_id);
EXCEPTION
  WHEN OTHERS THEN
    -- Postgres automatically rolls back the entire transaction here
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;
