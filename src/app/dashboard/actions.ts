'use server'

import { createClient } from '@/utils/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import { requireEditor, requireWriteAccess, requireSuperAdmin } from '@/lib/auth-check'

export type ActionResponse = {
  success: boolean
  message: string
}

export async function createProject(formData: FormData): Promise<ActionResponse> {
  // 1. SECURITY: Verify user is authenticated AND is an Editor
  try {
    await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  // 2. Extract Data from Form
  // Core fields
  const contract_no = formData.get('contract_no') as string
  const name = formData.get('name') as string
  const location = formData.get('location') as string
  const award_date = formData.get('award_date') as string
  const duration_days = Number(formData.get('duration_days'))
  const end_date_target = formData.get('end_date_target') as string
  const contract_value = Number(formData.get('contract_value'))
  const contingency_rate = Number(formData.get('contingency_rate') || 10)

  // New fields from AI extraction
  const parent_scheme_name = formData.get('parent_scheme_name') as string || null
  const client_division = formData.get('client_division') as string || null
  const approving_authority = formData.get('approving_authority') as string || null
  const variation_notes = formData.get('variation_notes') as string || null

  // Checkbox logic: 'on' means true, null means false
  const has_vat = formData.get('has_vat') === 'on'

  // 3. Validation
  if (!contract_no || !name || !award_date || !contract_value) {
    return { success: false, message: 'Missing required contract fields.' }
  }

  // 4. Check for Duplicate Contract No
  const { data: existing } = await supabase
    .from('projects')
    .select('id')
    .eq('contract_no', contract_no)
    .single()

  if (existing) {
    return { success: false, message: 'Error: A project with this Contract Number already exists.' }
  }

  // 5. Insert Data with new fields
  const { error } = await supabase.from('projects').insert({
    contract_no,
    name,
    location,
    award_date,
    duration_days,
    end_date_target,
    contract_value,
    contingency_rate,
    has_vat,
    parent_scheme_name,
    client_division,
    approving_authority,
    original_completion_date: end_date_target, // Set initial target as original
    revised_completion_date: end_date_target,  // Same at creation time
    variation_notes,
    status: 'active' // Default status
  })

  if (error) {
    console.error("DB Error:", error)
    return { success: false, message: 'Failed to create project in database.' }
  }

  revalidatePath('/dashboard', 'layout')
  return { success: true, message: 'Project Contract initialized successfully.' }
}

export async function updateProjectAction(formData: FormData): Promise<ActionResponse> {
  const id = formData.get('id') as string
  if (!id) return { success: false, message: 'Project ID is required' }

  // 1. Verify user is authorized to update (must be an Editor with assigned write access to this project)
  try {
    await requireWriteAccess(id)
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const name = formData.get('name') as string
  const location = formData.get('location') as string
  const parent_scheme_name = formData.get('parent_scheme_name') as string || null
  const client_division = formData.get('client_division') as string || null
  const contract_value = Number(formData.get('contract_value'))
  const contingency_rate = Number(formData.get('contingency_rate') || 10)

  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await supabaseAdmin
    .from('projects')
    .update({
      name,
      location,
      parent_scheme_name,
      client_division,
      contract_value,
      contingency_rate
    })
    .eq('id', id)

  if (error) {
    console.error("Update DB Error:", error)
    return { success: false, message: 'Failed to update project.' }
  }

  revalidatePath(`/dashboard/projects/${id}/settings`)
  revalidatePath(`/dashboard/projects/${id}`)
  revalidatePath('/dashboard/projects', 'page')
  revalidatePath('/dashboard', 'layout')
  return { success: true, message: 'Project updated successfully.' }
}

export async function updateProjectStatusAction(formData: FormData): Promise<ActionResponse> {
  const id = formData.get('id') as string
  const status = formData.get('status') as string

  if (!id || !status) return { success: false, message: 'Project ID and Status are required' }

  // 1. Verify user is authorized to update (must be an Editor with assigned write access to this project)
  try {
    await requireWriteAccess(id)
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  // 2. Use Admin Client to bypass silent RLS failures on UPDATE
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await supabaseAdmin
    .from('projects')
    .update({ status })
    .eq('id', id)

  if (error) {
    console.error("Status Update Error:", error)
    return { success: false, message: 'Failed to update project status.' }
  }

  revalidatePath(`/dashboard/projects/${id}/settings`)
  revalidatePath(`/dashboard/projects/${id}`)
  revalidatePath('/dashboard/projects', 'page')
  revalidatePath('/dashboard', 'layout')
  return { success: true, message: 'Project status updated successfully.' }
}

export async function deleteProjectAction(formData: FormData): Promise<ActionResponse> {
  // 1. Verify user is authorized to delete (must be Super Admin)
  try {
    await requireSuperAdmin()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const id = formData.get('id') as string
  if (!id) return { success: false, message: 'Project ID is required' }

  // 2. Perform Soft Delete (Updating the deleted_at timestamp)
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await supabaseAdmin
    .from('projects')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) {
    console.error("Delete Project Error:", error)
    return { success: false, message: 'Failed to delete project.' }
  }

  revalidatePath(`/dashboard/projects/${id}/settings`)
  revalidatePath(`/dashboard/projects/${id}`)
  revalidatePath('/dashboard/projects', 'page')
  revalidatePath('/dashboard', 'layout')

  return { success: true, message: 'Project deleted successfully.' }
}
