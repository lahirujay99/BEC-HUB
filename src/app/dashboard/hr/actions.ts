'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function giveAdvance(formData: FormData) {
  const supabase = await createClient()

  // 1. Check Editor Auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, message: 'Unauthorized' }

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