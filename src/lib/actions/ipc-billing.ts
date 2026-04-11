"use server"

import { createClient } from "@/utils/supabase/server"
import { CreateIpcInput, CreateIpcSchema, UpdateIpcLineItemInput, UpdateIpcLineItemSchema, UpdateIpcStatusInput, UpdateIpcStatusSchema, CertifyIpcLineItemInput, CertifyIpcLineItemSchema, UpdateIpcFinancialsInput, UpdateIpcFinancialsSchema, UpdateProjectFinancialSettingsSchema } from "@/lib/schemas/ipc-billing"
import { revalidatePath } from "next/cache"
import { requireProjectAccess } from "@/lib/auth-check"

import { ActionResponse } from '@/types/actions'
import { createLogger } from "@/lib/logger";
const logger = createLogger("ipc-billing");


/**
 * Creates a new Draft IPC and auto-populates line items.
 */
export async function createIpcAction(
    projectId: string,
    input: CreateIpcInput
): Promise<ActionResponse> {
    const supabase = await createClient()

    // Validate Input
    const validated = CreateIpcSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    const { data: userAuth, error: authError } = await supabase.auth.getUser()
    if (authError || !userAuth.user) {
        return { success: false, error: "Authentication required" }
    }

    // Wrap in a transaction-like RPC if complex, but here we do it sequentially.
    // 1. Insert header
    const { data: header, error: headerError } = await supabase
        .from('ipc_headers')
        .insert({
            project_id: projectId,
            ipc_number: validated.data.ipc_number,
            period_start: validated.data.period_start,
            period_end: validated.data.period_end,
            status: 'Draft',
            idempotency_key: validated.data.idempotency_key || null
        })
        .select()
        .single()

    if (headerError) {
        logger.error({ err: headerError }, "Create IPC Error:")
        if (headerError.code === '23505') {
            if (validated.data.idempotency_key && headerError.message.includes('idempotency_key')) {
                const { data: existing } = await supabase
                    .from('ipc_headers')
                    .select('*')
                    .eq('idempotency_key', validated.data.idempotency_key)
                    .single()
                if (existing) return { success: true, data: existing }
            }
            return { success: false, error: "An IPC with this number already exists for this project." }
        }
        return { success: false, error: "Failed to create IPC header." }
    }

    // 2. Fetch all current BOQ leaf nodes for the project to auto-populate lines
    const { data: boqNodes, error: boqError } = await supabase
        .from('contract_boq_nodes')
        .select('id')
        .eq('project_id', projectId)
        .eq('is_leaf', true)

    if (boqError) {
        logger.error({ err: boqError }, "Failed to fetch BOQ nodes for IPC population:")
        // Note: Header was created, but lines failed. We should ideally roll back or clean up.
        // For now, we allow the user to see the empty draft and maybe regenerate lines later.
        return { success: true, data: header, error: "IPC created but failed to auto-populate BOQ line items." }
    }

    if (boqNodes && boqNodes.length > 0) {
        const lineItemsPayload = boqNodes.map((node) => ({
            ipc_header_id: header.id,
            boq_node_id: node.id,
            claimed_qty: 0,
            certified_qty: 0
        }))

        const { error: linesError } = await supabase
            .from('ipc_line_items')
            .insert(lineItemsPayload)

        if (linesError) {
            logger.error({ err: linesError }, "Failed to insert IPC line items:")
            // Rollback: soft-delete the orphaned header
            await supabase
                .from('ipc_headers')
                .update({ deleted_at: new Date().toISOString() })
                .eq('id', header.id)
            return { success: false, error: "Failed to populate BOQ line items. IPC was not created." }
        }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    return { success: true, data: header }
}

/**
 * Gets all IPCs for a project.
 */
export async function getProjectIpcsAction(projectId: string): Promise<ActionResponse<any[]>> {
    try {
        await requireProjectAccess(projectId)
    } catch (err: any) {
        return { success: false, error: err.message || "Unauthorized" }
    }
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('ipc_headers')
        .select('*')
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .order('ipc_number', { ascending: false })

    if (error) {
        logger.error({ err: error }, "Fetch IPCs Error:")
        return { success: false, error: "Failed to fetch IPCs." }
    }

    return { success: true, data }
}

/**
 * Updates a specific IPC line item's CLAIMED quantity (for Contractors/Drafts).
 */
export async function updateIpcClaimAction(
    projectId: string,
    lineItemId: string,
    input: UpdateIpcLineItemInput
): Promise<ActionResponse> {
    const supabase = await createClient()

    const validated = UpdateIpcLineItemSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    // Verify line item belongs to this project via its IPC header
    const { data: lineCheck } = await supabase
        .from('ipc_line_items')
        .select('id, ipc_header_id')
        .eq('id', lineItemId)
        .single()

    if (lineCheck) {
        const { data: headerCheck } = await supabase
            .from('ipc_headers')
            .select('id')
            .eq('id', lineCheck.ipc_header_id)
            .eq('project_id', projectId)
            .single()
        if (!headerCheck) {
            return { success: false, error: "Line item not found in this project." }
        }
    } else {
        return { success: false, error: "Line item not found." }
    }

    const updateData: Record<string, number> = { claimed_qty: validated.data.claimed_qty };
    if (validated.data.claimed_amount !== undefined) {
        updateData.claimed_amount = validated.data.claimed_amount;
    }

    const { error } = await supabase
        .from('ipc_line_items')
        .update(updateData)
        .eq('id', lineItemId)

    if (error) {
        logger.error({ err: error }, "Update Line Item Error:")
        return { success: false, error: "Failed to update claimed quantity." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    return { success: true }
}

/**
 * Updates a specific IPC line item's CERTIFIED quantity and prevents overbilling.
 */
export async function certifyIpcLineItemAction(
    projectId: string,
    lineItemId: string,
    input: CertifyIpcLineItemInput
): Promise<ActionResponse> {
    const supabase = await createClient()

    const { data: userAuth, error: authError } = await supabase.auth.getUser()
    if (authError || !userAuth.user) {
        return { success: false, error: "Authentication required" }
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userAuth.user.id)
        .single()

    if (!profile || !['editor', 'executive'].includes(profile.role)) {
        return { success: false, error: "Only Editors or Executives can certify quantities." }
    }

    const validated = CertifyIpcLineItemSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    const updateData: Record<string, number> = { certified_qty: validated.data.certified_qty };
    if (validated.data.certified_amount !== undefined) {
        updateData.certified_amount = validated.data.certified_amount;
    }

    // Try updating. The database trigger check_overbilling() will RAISE EXCEPTION if limits exceeded.
    const { error } = await supabase
        .from('ipc_line_items')
        .update(updateData)
        .eq('id', lineItemId)

    if (error) {
        logger.error({ err: error }, "Certify Line Item Error:")
        if (error.message && error.message.includes('OVERBILLING BLOCKED')) {
            return { success: false, error: "Validation failed: Certified quantity exceeds maximum allowed base + variations for this node." }
        }
        return { success: false, error: "Failed to update certified quantity." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    return { success: true }
}

/**
 * Updates the overall status of an IPC.
 */
export async function updateIpcStatusAction(
    projectId: string,
    ipcId: string,
    input: UpdateIpcStatusInput
): Promise<ActionResponse> {
    const supabase = await createClient()

    const validated = UpdateIpcStatusSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    const { data: userAuth, error: authError } = await supabase.auth.getUser()
    if (authError || !userAuth.user) {
        return { success: false, error: "Authentication required" }
    }

    // Fetch current version for optimistic locking
    const { data: currentIpc, error: fetchError } = await supabase
        .from('ipc_headers')
        .select('version')
        .eq('id', ipcId)
        .single()

    if (fetchError || !currentIpc) {
        return { success: false, error: "IPC not found." }
    }

    const updates: Record<string, unknown> = {
        status: validated.data.status,
        updated_at: new Date().toISOString(),
        version: currentIpc.version + 1
    }

    if (validated.data.status === 'Certified' || validated.data.status === 'Paid' || validated.data.status === 'Awaiting_CEO') {
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', userAuth.user.id)
            .single()

        if (validated.data.status === 'Awaiting_CEO') {
            if (profile?.role !== 'super_admin') {
                return { success: false, error: "Only Super Admins can escalate to CEO." }
            }
        } else {
            if (!profile || !['super_admin', 'executive'].includes(profile.role)) {
                return { success: false, error: "Only Super Admins or Executives can certify or mark an IPC as Paid." }
            }
        }
    }

    if (validated.data.status === 'Certified') {
        updates.certified_by = userAuth.user.id
        updates.certified_at = new Date().toISOString()

        // At Certification, we must compute and lock in the Gross Certified, Deductions, VAT, and Net Payment
        const { data: lines } = await supabase
            .from('ipc_line_items')
            .select(`
                certified_qty,
                certified_amount,
                boq_node_id,
                contract_boq_nodes ( is_provisional )
            `)
            .eq('ipc_header_id', ipcId)

        let grossCertified = 0
        if (lines) {
            // Fetch effective rates from v_revised_boq (includes variation rate overrides for SSR)
            const boqNodeIds = lines.map((l: { boq_node_id: string }) => l.boq_node_id).filter(Boolean)
            const { data: revisedNodes } = await supabase
                .from('v_revised_boq')
                .select('id, effective_rate')
                .in('id', boqNodeIds)

            const rateMap = new Map(
                (revisedNodes || []).map((n: { id: string, effective_rate: string | number }) => [n.id, Number(n.effective_rate) || 0])
            )

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            grossCertified = lines.reduce((sum: number, item: any) => {
                const node = item.contract_boq_nodes;
                const nodeData = Array.isArray(node) ? node[0] : node;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                if ((nodeData as any)?.is_provisional) {
                    return sum + (Number(item.certified_amount) || 0);
                }
                const rate = rateMap.get(item.boq_node_id) || 0;
                return sum + (Number(item.certified_qty) * rate);
            }, 0)
        }

        // Fetch current deductions from header (in case they were saved earlier)
        const { data: currentHeader } = await supabase
            .from('ipc_headers')
            .select('advance_recovery_amount, retention_held_amount, other_deductions_amount')
            .eq('id', ipcId)
            .single()

        const adv = currentHeader?.advance_recovery_amount || 0
        const ret = currentHeader?.retention_held_amount || 0
        const oth = currentHeader?.other_deductions_amount || 0

        const totalDeductions = adv + ret + oth

        // Fetch project VAT settings (configurable, not hardcoded)
        const { data: projectSettings } = await supabase
            .from('projects')
            .select('has_vat, vat_rate')
            .eq('id', projectId)
            .single()

        // VAT on NET after deductions (per FIDIC Clause 14.1 standard)
        const netBeforeVat = grossCertified - totalDeductions
        const vatRatePct = projectSettings?.has_vat ? (Number(projectSettings.vat_rate) || 18) : 0
        const vat = netBeforeVat * (vatRatePct / 100)

        // Net Payment Due = (Gross - Deductions) + VAT
        const netPayment = netBeforeVat + vat

        updates.gross_certified_amount = grossCertified
        updates.vat_amount = vat
        updates.net_payment_due = netPayment
        updates.vat_withheld_amount = 0 // Default; override via Edit Financials if needed // FIX: Populating column
    }



    const { error, data: updatedData } = await supabase
        .from('ipc_headers')
        .update(updates)
        .eq('id', ipcId)
        .eq('project_id', projectId)
        .eq('version', currentIpc.version) // Optimistic lock check
        .select()

    if (error) {
        logger.error({ err: error }, "Update IPC Status Error:")
        return { success: false, error: "Failed to update IPC status." }
    }

    if (!updatedData || updatedData.length === 0) {
        return { success: false, error: "The IPC has been modified by another user. Please refresh and try again." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    return { success: true }
}

/**
 * Gets specific IPC Details (Header + Line Items).
 */
export async function getIpcDetailsAction(projectId: string, ipcId: string): Promise<ActionResponse<any>> {
    try {
        await requireProjectAccess(projectId)
    } catch (err: any) {
        return { success: false, error: err.message || "Unauthorized" }
    }
    const supabase = await createClient()

    // Get the header (without profile join due to missing FK constraint)
    const { data: headerData, error: headerError } = await supabase
        .from('ipc_headers')
        .select('*')
        .eq('id', ipcId)
        .eq('project_id', projectId)
        .single()

    if (headerError || !headerData) {
        logger.error({ err: headerError }, "Fetch IPC Header Error:")
        return { success: false, error: "Failed to fetch IPC details." }
    }

    // Get the line items joined with BOQ nodes
    const { data: lineItems, error: linesError } = await supabase
        .from('ipc_line_items')
        .select(`
            id,
            claimed_qty,
            claimed_amount,
            certified_qty,
            certified_amount,
            contract_boq_nodes (
                id,
                cesmm3_code,
                description,
                uom,
                baseline_qty,
                baseline_rate_lkr,
                sort_order,
                path,
                is_provisional,
                provisional_amount
            )
        `)
        .eq('ipc_header_id', ipcId)

    if (linesError) {
        logger.error({ err: linesError }, "Fetch IPC Lines Error:")
        return { success: false, error: "Failed to fetch IPC line items." }
    }

    // Sort lines by the underlying ltree path (approximated here via JS string sorting)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sortedLines = (lineItems || []).sort((a: any, b: any) => {
        const pathA = a.contract_boq_nodes?.path || ''
        const pathB = b.contract_boq_nodes?.path || ''
        return pathA.localeCompare(pathB)
    })

    // Fetch certifier profile manually if it exists
    let certifier = null
    if (headerData.certified_by) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, email')
            .eq('id', headerData.certified_by)
            .single()
        certifier = profile
    }

    // Calculate previous retention total from other certified/paid IPCs
    const { data: otherIpcs } = await supabase
        .from('ipc_headers')
        .select('retention_held_amount')
        .eq('project_id', projectId)
        .neq('id', ipcId)
        .is('deleted_at', null)
        .in('status', ['Certified', 'Paid'])

    const previousRetentionTotal = (otherIpcs || [])
        .reduce((sum, i) => sum + (Number(i.retention_held_amount) || 0), 0)

    const header = {
        ...headerData,
        certifier,
        previous_retention_total: previousRetentionTotal
    }

    return {
        success: true,
        data: {
            header,
            lineItems: sortedLines
        }
    }
}

/**
 * Updates the financial deductions on an IPC Header (Draft or Submitted status).
 */
export async function updateIpcFinancialsAction(
    projectId: string,
    ipcId: string,
    input: UpdateIpcFinancialsInput
): Promise<ActionResponse> {
    const supabase = await createClient()

    const { data: userAuth, error: authError } = await supabase.auth.getUser()
    if (authError || !userAuth.user) {
        return { success: false, error: "Authentication required" }
    }

    const validated = UpdateIpcFinancialsSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userAuth.user.id)
        .single()

    if (!profile || !['editor', 'executive'].includes(profile.role)) {
        return { success: false, error: "Only Editors or Executives can update financial deductions." }
    }

    // Only allow if not yet Certified/Paid
    const { data: header } = await supabase
        .from('ipc_headers')
        .select('status')
        .eq('id', ipcId)
        .single()

    if (!header || ['Certified', 'Paid'].includes(header.status)) {
        return { success: false, error: "Cannot modify deductions on a Certified or Paid IPC." }
    }

    // --- Retention Ceiling Check ---
    if (validated.data.retention_held_amount > 0) {
        const { data: project } = await supabase
            .from('projects')
            .select('contract_value')
            .eq('id', projectId)
            .single()

        if (project) {
            const contractValue = Number(project.contract_value) || 0
            const maxRetention = contractValue * 0.05 // 5% ceiling

            const { data: otherIpcs } = await supabase
                .from('ipc_headers')
                .select('retention_held_amount')
                .eq('project_id', projectId)
                .neq('id', ipcId) // Exclude current IPC
                .is('deleted_at', null)
                .in('status', ['Certified', 'Paid'])

            const previousRetention = (otherIpcs || [])
                .reduce((sum, i) => sum + (Number(i.retention_held_amount) || 0), 0)

            const remainingAllowable = Math.max(0, maxRetention - previousRetention)

            if (validated.data.retention_held_amount > remainingAllowable) {
                return {
                    success: false,
                    error: `Retention ceiling exceeded. Maximum total retention is 5% of contract value (LKR ${maxRetention.toLocaleString('en-LK')}). Already held: LKR ${previousRetention.toLocaleString('en-LK')}. Remaining allowable: LKR ${remainingAllowable.toLocaleString('en-LK')}.`
                }
            }
        }
    }
    // --------------------------------

    const { error } = await supabase
        .from('ipc_headers')
        .update({
            advance_recovery_amount: validated.data.advance_recovery_amount,
            retention_held_amount: validated.data.retention_held_amount,
            other_deductions_amount: validated.data.other_deductions_amount,
            updated_at: new Date().toISOString()
        })
        .eq('id', ipcId)
        .eq('project_id', projectId)

    if (error) {
        logger.error({ err: error }, "Update IPC Financials Error:")
        return { success: false, error: "Failed to update financial deductions." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    revalidatePath(`/dashboard/projects/${projectId}/contract/ipc/${ipcId}`)
    return { success: true }
}

// ══════════════════════════════════════════════════════════════════
// Update Project Financial Settings (VAT, Retention)
// ══════════════════════════════════════════════════════════════════
export async function updateProjectFinancialSettingsAction(
    projectId: string,
    input: { vat_rate?: number; retention_rate_per_ipc?: number; retention_ceiling_pct?: number }
) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { success: false, error: "Authentication required" }
    }

    // Validate with Zod schema
    const validated = UpdateProjectFinancialSettingsSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues.map((e: { message: string }) => e.message).join(', ') }
    }

    // Build update payload (only include fields that were provided)
    const updates: Record<string, any> = { updated_at: new Date().toISOString() }
    if (validated.data.vat_rate !== undefined) updates.vat_rate = validated.data.vat_rate
    if (validated.data.retention_rate_per_ipc !== undefined) updates.retention_rate_per_ipc = validated.data.retention_rate_per_ipc
    if (validated.data.retention_ceiling_pct !== undefined) updates.retention_ceiling_pct = validated.data.retention_ceiling_pct

    const { error } = await supabase
        .from('projects')
        .update(updates)
        .eq('id', projectId)

    if (error) {
        logger.error({ err: error }, "Update Project Financial Settings Error:")
        return { success: false, error: "Failed to update project financial settings." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    return { success: true }
}
