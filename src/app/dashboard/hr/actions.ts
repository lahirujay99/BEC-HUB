'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'

export async function giveAdvance(formData: FormData) {
  // 1. SECURITY: Verify user is authenticated AND is an Editor
  let user
  try {
    user = await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  // 2. Extract Data
  const employeeId = formData.get('employee_id') as string
  const amount = Number(formData.get('amount'))
  const notes = formData.get('notes') as string

  if (!employeeId || amount <= 0) {
    return { success: false, message: 'Invalid employee or amount' }
  }

  // 3. Record the Advance (Audit Trail auto-filled via user.id)
  const { error } = await supabase
    .from('salary_advances')
    .insert({
      user_id: employeeId,
      amount: amount,
      notes: notes,
      approved_by: user.id
    })

  if (error) {
    console.error("Advance Error:", error)
    return { success: false, message: 'Database failed to record advance.' }
  }

  revalidatePath('/dashboard/hr')
  return { success: true, message: `recorded successfully.` }
}

export async function createUser(formData: FormData) {
  // 1. SECURITY: Verify user is authenticated AND is an Editor
  let currentUser
  try {
    currentUser = await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  // Use the admin client to bypass auth restrictions for user creation
  const { createAdminClient } = await import('@/utils/supabase/admin')
  const supabaseAdmin = createAdminClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('full_name') as string
  const role = formData.get('role') as string

  // Auditor specific projects
  const projectIdsJson = formData.get('project_ids') as string
  let projectIds: string[] = []
  if (projectIdsJson) {
    try {
      projectIds = JSON.parse(projectIdsJson)
    } catch (e) {
      console.error("Failed to parse project IDs", e)
    }
  }

  if (!email || !password || !fullName || !role) {
    return { success: false, message: 'Missing required fields' }
  }

  // 2. Create Auth User
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // Auto confirm
  })

  if (authError || !authData.user) {
    console.error("Auth Create Error:", authError)
    return { success: false, message: authError?.message || "Failed to create user in Auth system" }
  }

  const newUserId = authData.user.id

  // 3. Update the automatically created Profile with correct Role and Name
  // Note: Sometimes triggers create the profile automatically, we update it.
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .update({
      full_name: fullName,
      role: role
    })
    .eq('id', newUserId)

  if (profileError) {
    // If the profile didn't auto-create, insert it
    const { error: insertError } = await supabaseAdmin.from('profiles').insert({
      id: newUserId,
      full_name: fullName,
      role: role,
      email: email
    })
    if (insertError) {
      console.error("Profile Error:", profileError, insertError)
      return { success: false, message: "User auth created, but profile update failed." }
    }
  }

  // 4. If Auditor, assign them to selected projects via `project_permissions` Guest List
  if (role === 'auditor' && projectIds.length > 0) {
    const permissionsToInsert = projectIds.map(projectId => ({
      project_id: projectId,
      user_id: newUserId,
      granted_by: currentUser.id
    }))

    const { error: permError } = await supabaseAdmin
      .from('project_permissions')
      .insert(permissionsToInsert)

    if (permError) {
      console.error("Permissions Error:", permError)
      return { success: false, message: "User created, but failed to assign project permissions." }
    }
  }

  revalidatePath('/dashboard/hr')
  return { success: true, message: "User created successfully." }
}
