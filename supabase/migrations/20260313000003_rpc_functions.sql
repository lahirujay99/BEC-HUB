-- ==============================================================================
-- Atomic Transaction Functions (RPC)
-- ==============================================================================

-- 1. Bulk Receive Stock (GRN)
-- Replaces fragile multi-step client logic with a single atomic transaction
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
  -- 1. Insert Header
  INSERT INTO material_issue_notes (
    project_id, min_number, store_name, requesting_site, cost_code, 
    issue_date, vehicle_no, name_of_person, purpose, grand_total, 
    evidence_url, notes, status, created_by
  ) VALUES (
    p_project_id, p_header->>'min_number', p_header->>'store_name', p_header->>'requesting_site', p_header->>'cost_code',
    (p_header->>'issue_date')::date, p_header->>'vehicle_no', p_header->>'name_of_person', p_header->>'purpose', (p_header->>'grand_total')::numeric,
    p_header->>'evidence_url', p_header->>'notes', 'received', p_performed_by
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


-- 2. Record Material Usage
-- Atomically checks stock, checks limits, deducts, and logs
CREATE OR REPLACE FUNCTION fn_record_material_usage(
  p_project_id uuid,
  p_log_id uuid,
  p_inventory_id uuid,
  p_qty_used numeric,
  p_log_date date,
  p_performed_by uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_stock numeric;
  v_boq_node_id uuid;
  v_item_name text;
  v_boq_limit numeric;
  v_related_inventory_ids uuid[];
  v_total_used_so_far numeric;
BEGIN
  -- Lock the inventory row to prevent concurrent modifications
  SELECT quantity_in_stock, boq_node_id, item_name 
  INTO v_current_stock, v_boq_node_id, v_item_name
  FROM inventory 
  WHERE id = p_inventory_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Item not found');
  END IF;

  -- 1. Basic Stock Check
  IF v_current_stock < p_qty_used THEN
    RETURN jsonb_build_object('success', false, 'message', 'Not enough stock! Available: ' || v_current_stock);
  END IF;

  -- 2. BOQ Limit Check (if attached to BOQ)
  IF v_boq_node_id IS NOT NULL THEN
    SELECT effective_boq_limit INTO v_boq_limit
    FROM v_revised_boq
    WHERE id = v_boq_node_id;

    IF v_boq_limit IS NOT NULL THEN
      -- Get all inventory items mapped to this same BOQ node
      SELECT array_agg(id) INTO v_related_inventory_ids
      FROM inventory WHERE boq_node_id = v_boq_node_id;

      -- Sum up all CONSUME transactions for these items
      SELECT COALESCE(sum(quantity), 0) INTO v_total_used_so_far
      FROM inventory_transactions
      WHERE type = 'CONSUME' AND inventory_id = ANY(v_related_inventory_ids);

      IF (v_total_used_so_far + p_qty_used) > v_boq_limit THEN
        RETURN jsonb_build_object(
          'success', false, 
          'message', 'BOQ Limit Exceeded! Max allowed: ' || v_boq_limit || '. Currently used: ' || v_total_used_so_far || '. Adding ' || p_qty_used || ' exceeds limit.'
        );
      END IF;
    END IF;
  END IF;

  -- 3. Deduct Stock
  UPDATE inventory 
  SET quantity_in_stock = quantity_in_stock - p_qty_used
  WHERE id = p_inventory_id;

  -- 4. Record Daily Usage (for IPC auto-fill)
  INSERT INTO daily_material_usage (log_id, inventory_id, quantity_used)
  VALUES (p_log_id, p_inventory_id, p_qty_used);

  -- 5. Record Transaction History
  INSERT INTO inventory_transactions (
    project_id, inventory_id, type, quantity, reference_number,
    reason, daily_log_id, performed_by
  ) VALUES (
    p_project_id, p_inventory_id, 'CONSUME', p_qty_used, 'Daily Log (' || to_char(p_log_date, 'Mon DD, YYYY') || ')',
    'Daily Log Usage (Log ID: ...' || RIGHT(p_log_id::text, 4) || ')', p_log_id, p_performed_by
  );

  RETURN jsonb_build_object('success', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'message', SQLERRM);
END;
$$;


-- 3. Delete Daily Log Safely
-- Reverts all inventory reliably using the daily_log_id FK, then deletes parent
CREATE OR REPLACE FUNCTION fn_delete_daily_log(
  p_log_id uuid,
  p_project_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_usage record;
BEGIN
  -- 1. Loop through all material used in this log and revert stock
  -- Lock the inventory rows as we go
  FOR v_usage IN 
    SELECT inventory_id, quantity_used 
    FROM daily_material_usage 
    WHERE log_id = p_log_id
  LOOP
    UPDATE inventory 
    SET quantity_in_stock = quantity_in_stock + v_usage.quantity_used
    WHERE id = v_usage.inventory_id;
  END LOOP;

  -- 2. Delete inventory history tracking using strict FK
  DELETE FROM inventory_transactions
  WHERE daily_log_id = p_log_id;

  -- 3. Delete Child Records (Explicit cleanup)
  DELETE FROM daily_material_usage WHERE log_id = p_log_id;
  DELETE FROM daily_labour WHERE log_id = p_log_id;
  DELETE FROM daily_equipment WHERE log_id = p_log_id;
  DELETE FROM daily_visitors WHERE log_id = p_log_id;
  DELETE FROM weather_evidence WHERE log_id = p_log_id;
  DELETE FROM daily_dpr_documents WHERE log_id = p_log_id;

  -- 4. Delete the main log
  DELETE FROM daily_logs WHERE id = p_log_id AND project_id = p_project_id;

  RETURN jsonb_build_object('success', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'message', SQLERRM);
END;
$$;
