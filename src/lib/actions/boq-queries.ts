"use server"

import { createClient } from "@/utils/supabase/server"
import { createLogger } from "@/lib/logger";
const logger = createLogger("boq-queries");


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
        logger.error({ err: error }, "Error fetching BOQ:")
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

export type BOQProgress = {
    revisedContractValue: number
    totalCertifiedValue: number
    physicalProgress: number
    totalNetPaid: number
    financialProgress: number
    earnedValue: number
    plannedValue: number
    costVariance: number
    scheduleVariance: number
    cpi: number
    spi: number
    ipcCount: number
    boqItemCount: number
}

export async function getProjectBOQProgressAction(
    projectId: string
): Promise<{ data?: BOQProgress, error?: string }> {
    const supabase = await createClient()

    // 1. Query v_revised_boq for all leaf nodes
    const { data: boqNodes, error: boqError } = await supabase
        .from('v_revised_boq')
        .select('revised_qty, effective_rate, total_certified_qty')
        .eq('project_id', projectId)
        .eq('is_leaf', true)

    if (boqError) return { error: "Failed to load BOQ data for progress computation." }

    let revisedContractValue = 0
    let totalCertifiedValue = 0
    let boqItemCount = boqNodes?.length || 0

    if (boqNodes) {
        boqNodes.forEach((n: any) => {
            const rq = Number(n.revised_qty) || 0
            const er = Number(n.effective_rate) || 0
            const cq = Number(n.total_certified_qty) || 0
            revisedContractValue += (rq * er)
            totalCertifiedValue += (cq * er)
        })
    }

    // 2. Query ipc_headers WHERE status IN ('Certified', 'Paid')
    const { data: ipcs, error: ipcsError } = await supabase
        .from('ipc_headers')
        .select('net_payment_due')
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .in('status', ['Certified', 'Paid'])

    if (ipcsError) return { error: "Failed to load IPC data." }

    let totalNetPaid = 0
    let ipcCount = ipcs?.length || 0
    if (ipcs) {
        ipcs.forEach((ipc: any) => {
            totalNetPaid += (Number(ipc.net_payment_due) || 0)
        })
    }

    // 3. Query project for duration info to calc PV
    const { data: project } = await supabase
        .from('projects')
        .select('award_date, duration_days, contract_value')
        .eq('id', projectId)
        .single()

    let plannedValue = 0
    if (project) {
        const awardDate = project.award_date ? new Date(project.award_date) : new Date()
        const today = new Date()
        const daysElapsed = Math.max(0, Math.floor((today.getTime() - awardDate.getTime()) / (1000 * 60 * 60 * 24)))
        const totalDays = Number(project.duration_days) || 1
        const scheduleFraction = Math.min(1, daysElapsed / totalDays)
        plannedValue = scheduleFraction * revisedContractValue
    }

    // Compute EVM metrics
    const earnedValue = totalCertifiedValue
    const actualCost = totalNetPaid

    // Physical & Financial Progress %
    const physicalProgress = revisedContractValue > 0 ? (totalCertifiedValue / revisedContractValue) * 100 : 0

    // Fall back to original contract_value if revised_qty is not fully established yet
    const contractValueBase = Number(project?.contract_value) || revisedContractValue
    const financialProgress = contractValueBase > 0 ? (totalNetPaid / contractValueBase) * 100 : 0

    // Variances and Indices
    const costVariance = earnedValue - actualCost
    const scheduleVariance = earnedValue - plannedValue

    // Guard against / 0
    const cpi = actualCost > 0 ? earnedValue / actualCost : (earnedValue > 0 ? 1 : 0)
    const spi = plannedValue > 0 ? earnedValue / plannedValue : (earnedValue > 0 ? 1 : 0)

    return {
        data: {
            revisedContractValue,
            totalCertifiedValue,
            physicalProgress,
            totalNetPaid,
            financialProgress,
            earnedValue,
            plannedValue,
            costVariance,
            scheduleVariance,
            cpi,
            spi,
            ipcCount,
            boqItemCount
        }
    }
}
