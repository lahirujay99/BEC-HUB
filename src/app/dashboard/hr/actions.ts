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