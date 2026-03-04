"use server"

import { createClient } from "@/utils/supabase/server"

export type BOQNodeView = {
    id: string
    project_id: string
    path: string
    cesmm3_code: string | null
    description: string
    uom: string | null
    baseline_qty: number
    baseline_rate_lkr: number
    is_provisional: boolean
    is_leaf: boolean
    is_locked: boolean
    approved_qty_delta: number
    revised_qty: number
    effective_rate: number
    revised_amount: number
    total_certified_qty: number
    remaining_qty: number

    // Computed for hierarchy UI
    depth: number
}

/**
 * Fetches the complete revised BOQ for a project, sorted correctly.
 * Assumes v_revised_boq view is created and available.
 */
export async function getProjectBOQAction(projectId: string): Promise<{ data?: BOQNodeView[], error?: string }> {
    const supabase = await createClient()

    // We should fetch from v_revised_boq, sorting by the ltree path and sort_order.
    // Wait, if we fetch from v_revised_boq, we need to sort it logically. 
    // In PostgreSQL ltree, sorting by path keeps children under parents sequentially.

    const { data, error } = await supabase
        .from('v_revised_boq')
        .select('*')
        .eq('project_id', projectId)
        .order('path', { ascending: true })

    if (error) {
        console.error("Error fetching BOQ:", error)
        return { error: "Failed to load Bill of Quantities data." }
    }

    // Calculate the depth locally based on ltree path dots
    // path 'B01' -> depth 0
    // path 'B01.H02' -> depth 1
    const processedData = data.map((node: any) => {
        const depth = (node.path.match(/\./g) || []).length;
        return {
            ...node,
            depth,
            baseline_qty: Number(node.baseline_qty || 0),
            baseline_rate_lkr: Number(node.baseline_rate_lkr || 0),
            approved_qty_delta: Number(node.approved_qty_delta || 0),
            revised_qty: Number(node.revised_qty || 0),
            effective_rate: Number(node.effective_rate || 0),
            revised_amount: Number(node.revised_amount || 0),
            total_certified_qty: Number(node.total_certified_qty || 0),
            remaining_qty: Number(node.remaining_qty || 0),
        } as BOQNodeView
    })

    return { data: processedData }
}
