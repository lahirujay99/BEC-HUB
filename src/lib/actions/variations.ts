"use server"

import { createClient } from "@/utils/supabase/server"
import { requireWriteAccess, requireProjectAccess } from "@/lib/auth-check"
import { CreateVariationSchema, CreateVariationInput, UpdateVariationStatusInput, UpdateVariationStatusSchema } from "@/lib/schemas/variation-ledger"
import { revalidatePath } from "next/cache"

import { ActionResponse } from '@/types/actions'
import { createLogger } from "@/lib/logger";
const logger = createLogger("variations");


/**
 * Creates a new variation record (EWO, OMISSION, or SSR) in Draft state.
 */
export async function createVariationAction(
    projectId: string,
    input: CreateVariationInput
): Promise<ActionResponse> {
    try {
        await requireWriteAccess(projectId)
    } catch (err: any) {
        return { success: false, error: err.message || "Unauthorized" }
    }
    const supabase = await createClient()

    // Validate Input
    const validated = CreateVariationSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    const { data: userAuth, error: authError } = await supabase.auth.getUser()
    if (authError || !userAuth.user) {
        return { success: false, error: "Authentication required" }
    }

    const payload = {
        ...validated.data,
        project_id: projectId,
        created_by: userAuth.user.id,
        status: "Draft",
        qty_delta: validated.data.qty_delta ?? 0,
        amount_override_lkr: validated.data.amount_override_lkr ?? null
    }

    const { data, error } = await supabase
        .from('variation_ledger')
        .insert(payload)
        .select()
        .single()

    if (error) {
        logger.error({ err: error }, "Variation Add Error:")

        if (error.code === '23505') { // Unique constraint violation
            return { success: false, error: "A variation with this Reference No already exists." }
        }

        return { success: false, error: "Failed to create variation. Please check inputs." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    revalidatePath(`/dashboard/projects/${projectId}/variations`)
    return { success: true, data }
}

/**
 * Fetches all variations for a specific project.
 */
export async function getProjectVariationsAction(projectId: string): Promise<ActionResponse<any[]>> {
    try {
        await requireProjectAccess(projectId)
    } catch (err: any) {
        return { success: false, error: err.message || "Unauthorized" }
    }
    const supabase = await createClient()

    // 1. Fetch variations and BOQ nodes
    const { data: variations, error } = await supabase
        .from('variation_ledger')
        .select(`
            *,
            boq_node:contract_boq_nodes (
                cesmm3_code,
                description,
                uom,
                baseline_qty,
                baseline_rate_lkr
            )
        `)
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })

    if (error) {
        logger.error({ err: error }, "Fetch Variations Error:")
        return { success: false, error: "Failed to fetch variations." }
    }

    if (!variations || variations.length === 0) {
        return { success: true, data: [] }
    }

    // 2. Fetch profiles manually because the Variation table lacks a hard foreign key reference to Profiles
    const profileIds = new Set<string>()
    variations.forEach(v => {
        if (v.created_by) profileIds.add(v.created_by)
        if (v.approved_by) profileIds.add(v.approved_by)
    })

    let profilesMap: Record<string, any> = {}
    if (profileIds.size > 0) {
        const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .in('id', Array.from(profileIds))

        if (profilesData) {
            profilesData.forEach(p => {
                profilesMap[p.id] = p
            })
        }
    }

    // 3. Merge profiles back into the variations
    const enrichedData = variations.map(v => ({
        ...v,
        creator: v.created_by ? profilesMap[v.created_by] : null,
        approver: v.approved_by ? profilesMap[v.approved_by] : null
    }))

    return { success: true, data: enrichedData }
}

/**
 * Updates the status of a variation (e.g., Pending, Approved, Rejected).
 */
export async function updateVariationStatusAction(
    projectId: string,
    variationId: string,
    input: UpdateVariationStatusInput
): Promise<ActionResponse> {
    const supabase = await createClient()

    // Validate Input
    const validated = UpdateVariationStatusSchema.safeParse(input)
    if (!validated.success) {
        return { success: false, error: validated.error.issues[0].message }
    }

    const { data: userAuth, error: authError } = await supabase.auth.getUser()
    if (authError || !userAuth.user) {
        return { success: false, error: "Authentication required" }
    }

    const { data: variation, error: fetchError } = await supabase
        .from('variation_ledger')
        .select('*')
        .eq('id', variationId)
        .single()

    if (fetchError || !variation) {
        return { success: false, error: "Variation not found." }
    }

    // Role-based Access and Maker-Checker for Approving/Rejecting/Escalating
    if (validated.data.status === 'Approved' || validated.data.status === 'Rejected' || validated.data.status === 'Awaiting_CEO') {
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
                return { success: false, error: "Only Super Admins or Executives can approve or reject variations." }
            }
            // Maker-Checker Rule
            // Super Admin acting as the creator cannot approve their own variation
            if (variation.created_by === userAuth.user.id) {
                return { success: false, error: "Maker-Checker violation: You cannot approve or reject a variation you created." }
            }
        }
    }

    const updates: any = {
        status: validated.data.status,
        updated_at: new Date().toISOString()
    }

    if (validated.data.status === 'Approved') {
        updates.approved_by = userAuth.user.id
        updates.approved_at = new Date().toISOString()
        updates.rejection_reason = null
    } else if (validated.data.status === 'Rejected') {
        updates.rejection_reason = validated.data.rejection_reason
    }

    const { data: updatedVariation, error: updateError } = await supabase
        .from('variation_ledger')
        .update(updates)
        .eq('id', variationId)
        .eq('project_id', projectId) // Extra safety
        .select()
        .single()

    if (updateError) {
        logger.error({ err: updateError }, "Update Variation Status Error:")
        return { success: false, error: "Failed to update variation status." }
    }

    // SSR AUTO-CREATION LOGIC
    if (validated.data.status === 'Approved' && variation.variation_type === 'SSR' && !variation.boq_node_id) {
        try {
            // 1. Generate a path for the new SSR item
            // We'll put them in a dedicated 'SSR' root or just at the top level
            // To keep it simple and clean, let's use a count-based suffix
            const { count } = await supabase
                .from('contract_boq_nodes')
                .select('*', { count: 'exact', head: true })
                .eq('project_id', projectId)
                .ilike('path', 'SSR%')

            const ssrIndex = (count || 0) + 1
            const ssrPath = `SSR_${String(ssrIndex).padStart(3, '0')}`

            // 2. Create the node
            const { data: newNode, error: nodeError } = await supabase
                .from('contract_boq_nodes')
                .insert({
                    project_id: projectId,
                    path: ssrPath,
                    sort_order: 9000 + ssrIndex, // High number to keep them grouped at bottom
                    is_leaf: true,
                    description: variation.description,
                    uom: variation.uom,
                    baseline_qty: 0,
                    baseline_rate_lkr: 0 // View will pick up the override rate from the variation
                })
                .select()
                .single()

            if (nodeError) throw nodeError

            // 3. Link the variation to the new node so it appears in v_revised_boq
            await supabase
                .from('variation_ledger')
                .update({ boq_node_id: newNode.id })
                .eq('id', variationId)

        } catch (err) {
            logger.error({ err: err }, "SSR BOQ Node Creation Error:")
            // We don't fail the whole action here because the status is already updated
            // but we might want to log this specifically.
        }
    }

    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    revalidatePath(`/dashboard/projects/${projectId}/variations`)
    return { success: true, data: updatedVariation }
}

/**
 * Deletes a Draft variation.
 */
export async function deleteDraftVariationAction(
    projectId: string,
    variationId: string
): Promise<ActionResponse> {
    try {
        await requireWriteAccess(projectId);
    } catch (err: any) {
        return { success: false, error: err.message || "Unauthorized" };
    }

    const supabase = await createClient()

    // We should only allow deleting Draft variations to maintain audit trails for others.
    const { error } = await supabase
        .from('variation_ledger')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', variationId)
        .eq('project_id', projectId)
        .eq('status', 'Draft')

    if (error) {
        logger.error({ err: error }, "Delete Variation Error:")
        return { success: false, error: "Failed to delete variation. Only Drafts can be deleted." }
    }

    revalidatePath(`/dashboard/projects/${projectId}/variations`)
    return { success: true }
}
