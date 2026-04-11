-- ==============================================================================
-- Add missing v_material_reconciliation view
-- This view powers the Material Reconciliation Card on the Inventory page,
-- comparing actual inventory consumption against revised BOQ quantities.
-- ==============================================================================

CREATE OR REPLACE VIEW v_material_reconciliation AS
SELECT
    inv.id AS inventory_id,
    inv.project_id,
    inv.item_name,
    inv.unit,
    inv.boq_node_id,
    boq.cesmm3_code AS boq_code,
    boq.description AS boq_description,
    boq.baseline_qty AS boq_planned_qty,
    boq.uom AS boq_uom,
    rb.revised_qty AS boq_revised_qty,
    COALESCE(rx.total_received, 0) AS total_received,
    COALESCE(rx.total_consumed, 0) AS total_consumed,
    inv.quantity_in_stock AS current_stock,
    rb.revised_qty - COALESCE(rx.total_consumed, 0) AS remaining_vs_boq,
    CASE 
        WHEN rb.revised_qty > 0 THEN 
            ROUND((COALESCE(rx.total_consumed, 0) / rb.revised_qty * 100)::numeric, 1)
        ELSE 0
    END AS consumption_pct
FROM inventory inv
INNER JOIN contract_boq_nodes boq ON boq.id = inv.boq_node_id
INNER JOIN v_revised_boq rb ON rb.id = inv.boq_node_id
LEFT JOIN LATERAL (
    SELECT
        SUM(CASE WHEN t.type IN ('RECEIVE', 'RETURN') THEN t.quantity ELSE 0 END) AS total_received,
        SUM(CASE WHEN t.type = 'CONSUME' THEN t.quantity ELSE 0 END) AS total_consumed
    FROM inventory_transactions t
    WHERE t.inventory_id = inv.id
) rx ON true
WHERE inv.boq_node_id IS NOT NULL
  AND inv.deleted_at IS NULL;
