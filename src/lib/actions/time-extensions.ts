'use server'

import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"
import { revalidatePath } from "next/cache"
import { requireEditor, requireProjectAccess, requireWriteAccess } from "@/lib/auth-check"
import { 
  CreateTimeExtensionSchema, 
  CreateTimeExtensionInput,
  ApproveTimeExtensionSchema,
  ApproveTimeExtensionInput,
  RejectTimeExtensionSchema,
  RejectTimeExtensionInput
} from "@/lib/schemas/time-extensions"

/**
 * Fetch all time extensions for a project
 */
export async function getProjectTimeExtensionsAction(projectId: string) {
  try {
    await requireProjectAccess(projectId)
    const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('time_extensions')
    .select(`
      *,
      requested_by_profile:profiles!requested_by(full_name),
      reviewed_by_profile:profiles!reviewed_by(full_name)
    `)
    .eq('project_id', projectId)
    .order('eot_number', { ascending: true })
    
    return { data, error: error?.message }
  } catch (error: any) {
    return { data: null, error: error.message }
  }
}

/**
 * Create a new EOT request (Draft status)
 */
export async function createTimeExtensionAction(projectId: string, input: CreateTimeExtensionInput) {
  try {
    const user = await requireWriteAccess(projectId)
    
    const validated = CreateTimeExtensionSchema.safeParse(input)
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message }
    }
    
    const supabase = await createClient()
    
    // Get next eot_number
    const { data: maxEot } = await supabase
      .from('time_extensions')
      .select('eot_number')
      .eq('project_id', projectId)
      .order('eot_number', { ascending: false })
      .limit(1)
      .single()
      
    const nextEot = maxEot ? (maxEot.eot_number + 1) : 1
    
    const insertData = {
      ...validated.data,
      project_id: projectId,
      eot_number: nextEot,
      requested_by: user.id,
      status: 'draft'
    }

    // Clean empty strings for optional date fields
    if (insertData.delay_event_date === "") delete insertData.delay_event_date;
    if (insertData.notice_date === "") delete insertData.notice_date;
    if (insertData.effective_from === "") delete insertData.effective_from;

    const { error } = await supabase
      .from('time_extensions')
      .insert(insertData)
      
    if (error) throw error
    
    revalidatePath(`/dashboard/projects/${projectId}/contract`)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Submit a draft EOT
 */
export async function submitTimeExtensionAction(extensionId: string) {
  try {
    const supabase = await createClient()

    const { data: extension } = await supabase
      .from('time_extensions')
      .select('project_id')
      .eq('id', extensionId)
      .single()
      
    if (!extension) throw new Error("Not found")
    await requireWriteAccess(extension.project_id)
      
    const { error } = await supabase
      .from('time_extensions')
      .update({ 
        status: 'submitted',
        updated_at: new Date().toISOString()
      })
      .eq('id', extensionId)
      .eq('status', 'draft')
      
    if (error) throw error
    
    if (extension) {
      revalidatePath(`/dashboard/projects/${extension.project_id}/contract`)
    }
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Approve an EOT and recalculate project completion date
 */
export async function approveTimeExtensionAction(extensionId: string, input: ApproveTimeExtensionInput) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error("Authentication required")

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (!profile || !['super_admin', 'executive'].includes(profile.role)) {
        throw new Error("Only Super Admins or Executives can approve EOTs.")
    }
    
    const validated = ApproveTimeExtensionSchema.safeParse(input)
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message }
    }
    
    const adminClient = createAdminClient()
    
    // 1. Get extension details
    const { data: extension } = await supabase
      .from('time_extensions')
      .select('project_id, requested_by')
      .eq('id', extensionId)
      .single()
      
    if (!extension) throw new Error("Extension not found")

    // Maker-checker rule
    if (extension.requested_by === user.id) {
        throw new Error("Maker-Checker violation: You cannot approve an EOT you requested.")
    }
    
    // 2. Update extension status
    const { error: updateError } = await supabase
      .from('time_extensions')
      .update({
        status: 'approved',
        approved_days: validated.data.approved_days,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', extensionId)
      .in('status', ['submitted', 'under_review'])
      
    if (updateError) throw updateError
    
    // 3. Recalculate revised date on projects table
    // Fetch project original date
    const { data: project } = await adminClient
      .from('projects')
      .select('original_completion_date')
      .eq('id', extension.project_id)
      .single()
      
    if (!project) throw new Error("Project not found")
    
    // Sum all approved days for this project
    const { data: approvedExtensions } = await adminClient
      .from('time_extensions')
      .select('approved_days')
      .eq('project_id', extension.project_id)
      .eq('status', 'approved')
      
    const totalApprovedDays = (approvedExtensions || []).reduce((sum, ext) => sum + (ext.approved_days || 0), 0)
    
    // Calculate new revised date
    const originalDate = new Date(project.original_completion_date)
    const revisedDate = new Date(originalDate.getTime() + totalApprovedDays * 24 * 60 * 60 * 1000)
    const revisedDateString = revisedDate.toISOString().split('T')[0]
    
    // Update core project record
    const { error: projectUpdateError } = await adminClient
      .from('projects')
      .update({
        revised_completion_date: revisedDateString
      })
      .eq('id', extension.project_id)
      
    if (projectUpdateError) throw projectUpdateError
    
    revalidatePath(`/dashboard/projects/${extension.project_id}/contract`)
    revalidatePath(`/dashboard/projects/${extension.project_id}/programme`)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Reject an EOT
 */
export async function rejectTimeExtensionAction(extensionId: string, input: RejectTimeExtensionInput) {
  try {
    const supabase = await createClient()
    
    const { data: extension } = await supabase
      .from('time_extensions')
      .select('project_id')
      .eq('id', extensionId)
      .single()
      
    if (!extension) throw new Error("Not found")
    const user = await requireWriteAccess(extension.project_id)
      
    const validated = RejectTimeExtensionSchema.safeParse(input)
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message }
    }

    const { error } = await supabase
      .from('time_extensions')
      .update({
        status: 'rejected',
        rejection_reason: validated.data.rejection_reason,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', extensionId)
      .in('status', ['submitted', 'under_review'])
      
    if (error) throw error
    
    if (extension) {
      revalidatePath(`/dashboard/projects/${extension.project_id}/contract`)
    }
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Withdraw an EOT request
 */
export async function withdrawTimeExtensionAction(extensionId: string) {
  try {
    const supabase = await createClient()
    
    const { data: extension } = await supabase
      .from('time_extensions')
      .select('project_id')
      .eq('id', extensionId)
      .single()
      
    if (!extension) throw new Error("Not found")
    await requireWriteAccess(extension.project_id)
      
    const { error } = await supabase
      .from('time_extensions')
      .update({
        status: 'withdrawn',
        updated_at: new Date().toISOString()
      })
      .eq('id', extensionId)
      .in('status', ['draft', 'submitted', 'under_review'])
      
    if (error) throw error
    
    if (extension) {
      revalidatePath(`/dashboard/projects/${extension.project_id}/contract`)
    }
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Delete a draft EOT
 */
export async function deleteTimeExtensionAction(extensionId: string) {
  try {
    const supabase = await createClient()
    
    const { data: extension } = await supabase
      .from('time_extensions')
      .select('project_id')
      .eq('id', extensionId)
      .single()

    if (!extension) throw new Error("Not found")
    await requireWriteAccess(extension.project_id)
      
    const { error } = await supabase
      .from('time_extensions')
      .delete()
      .eq('id', extensionId)
      .eq('status', 'draft')
      
    if (error) throw error
    
    if (extension) {
      revalidatePath(`/dashboard/projects/${extension.project_id}/contract`)
    }
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

/**
 * Escalate an EOT to CEO
 */
export async function escalateTimeExtensionAction(extensionId: string) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error("Authentication required")

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (!profile || profile.role !== 'super_admin') {
        throw new Error("Only Super Admins can escalate EOTs to CEO.")
    }
    
    const { data: extension } = await supabase
      .from('time_extensions')
      .select('project_id')
      .eq('id', extensionId)
      .single()
      
    if (!extension) throw new Error("Extension not found")
      
    const { error } = await supabase
      .from('time_extensions')
      .update({
        status: 'awaiting_ceo',
        updated_at: new Date().toISOString()
      })
      .eq('id', extensionId)
      .in('status', ['submitted', 'under_review'])
      
    if (error) throw error
    
    revalidatePath(`/dashboard/projects/${extension.project_id}/contract`)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
