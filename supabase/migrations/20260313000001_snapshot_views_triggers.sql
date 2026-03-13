-- ════════════════════════════════════════════════
-- SNAPSHOT: v_revised_boq view definition
-- Captured from production on 2026-03-13
-- ════════════════════════════════════════════════
CREATE OR REPLACE VIEW v_revised_boq AS
SELECT n.id,
    n.project_id,
    n.path,
    n.sort_order,
    n.is_leaf,
    n.cesmm3_code,
    n.description,
    n.uom,
    n.baseline_qty,
    n.baseline_rate_lkr,
    n.is_provisional,
    n.provisional_amount,
    n.wastage_allowance_pct,
    n.is_locked,
    COALESCE(v.approved_qty_delta, 0::numeric) AS approved_qty_delta,
    n.baseline_qty + COALESCE(v.approved_qty_delta, 0::numeric) AS revised_qty,
    COALESCE(v.rate_override, n.baseline_rate_lkr) AS effective_rate,
    CASE
        WHEN n.is_provisional = true THEN COALESCE(v.amount_override, n.provisional_amount)
        ELSE (n.baseline_qty + COALESCE(v.approved_qty_delta, 0::numeric))
             * COALESCE(v.rate_override, n.baseline_rate_lkr)
    END AS revised_amount,
    COALESCE(c.total_certified_qty, 0::numeric) AS total_certified_qty,
    COALESCE(c.total_certified_amount, 0::numeric) AS total_certified_amount,
    n.baseline_qty + COALESCE(v.approved_qty_delta, 0::numeric) 
        - COALESCE(c.total_certified_qty, 0::numeric) AS remaining_qty,
    (n.baseline_qty + COALESCE(v.approved_qty_delta, 0::numeric)) 
        * (1::numeric + COALESCE(n.wastage_allowance_pct, 5.00) / 100.0) AS effective_boq_limit
FROM contract_boq_nodes n
LEFT JOIN LATERAL (
    SELECT sum(vl.qty_delta) AS approved_qty_delta,
        (array_agg(vl.rate_override_lkr ORDER BY vl.approved_at DESC NULLS LAST))[1] AS rate_override,
        (array_agg(vl.amount_override_lkr ORDER BY vl.approved_at DESC NULLS LAST))[1] AS amount_override
    FROM variation_ledger vl
    WHERE vl.boq_node_id = n.id AND vl.status::text = 'Approved'::text
) v ON true
LEFT JOIN LATERAL (
    SELECT sum(li.certified_qty) AS total_certified_qty,
        sum(li.certified_amount) AS total_certified_amount
    FROM ipc_line_items li
    JOIN ipc_headers ih ON ih.id = li.ipc_header_id
    WHERE li.boq_node_id = n.id 
      AND (ih.status::text = ANY (ARRAY['Certified'::character varying, 'Paid'::character varying]::text[]))
) c ON true;

-- ════════════════════════════════════════════════
-- NOTE: prevent_overbilling trigger already exists
-- on ipc_line_items. Not recreating, just documenting.
-- To export its definition, run:
--   SELECT pg_get_functiondef(oid) 
--   FROM pg_proc WHERE proname = 'prevent_overbilling';
-- ════════════════════════════════════════════════
