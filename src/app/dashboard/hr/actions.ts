'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'
import { createSystemUser } from '@/lib/actions/user-management'
import { logAuditAction } from '@/lib/audit'
import { AdvanceSchema } from '@/lib/validations/user'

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
  const rawProjectId = formData.get('project_id') as string | null
  const projectId = rawProjectId === 'none' || !rawProjectId ? null : rawProjectId
  const amount = Number(formData.get('amount'))
  const notes = formData.get('notes') as string

  const validated = AdvanceSchema.safeParse({ employee_id: employeeId, project_id: projectId, amount, notes })
  if (!validated.success) return { success: false, message: validated.error.issues[0].message }

  // 3. Record the Advance (Audit Trail auto-filled via user.id)
  const { data: advance, error } = await supabase
    .from('salary_advances')
    .insert({
      user_id: employeeId,
      project_id: projectId,
      amount: amount,
      notes: notes,
      approved_by: user.id
    })
    .select('id').single()

  if (error) {
    console.error("Advance Error:", error)
    return { success: false, message: 'Database failed to record advance.' }
  }

  await logAuditAction({
    action: 'CREATE',
    entityType: 'advance',
    entityId: advance.id,
    changes: { user_id: employeeId, project_id: projectId, amount }
  })

  revalidatePath('/dashboard/hr')
  return { success: true, message: `recorded successfully.` }
}



export async function createUser(formData: FormData) {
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

  const result = await createSystemUser({ email, password, fullName, role, projectIds })

  if (result.success) {
    revalidatePath('/dashboard/hr')
    revalidatePath('/dashboard/settings') // Revalidate settings too just in case
    return { success: true, message: "User created successfully." }
  } else {
    return { success: false, message: result.error || "Failed to create user." }
  }
}
