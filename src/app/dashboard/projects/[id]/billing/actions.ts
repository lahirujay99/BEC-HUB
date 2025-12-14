'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createBill(formData: FormData, projectId: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, message: 'Unauthorized' }

  const bill_ref_no = formData.get('bill_ref_no') as string
  const total_amount = Number(formData.get('total_amount'))
  const description = formData.get('description') as string
  const status = formData.get('status') as string // 'draft' | 'submitted'

  if (!bill_ref_no || !total_amount) {
    return { success: false, message: 'Missing Bill No or Amount' }
  }

  const { error } = await supabase.from('bill_requests').insert({
    project_id: projectId,
    bill_ref_no,
    total_amount, // The "Submitted" amount
    description,
    status,
    created_at: new Date().toISOString()
  })

  if (error) return { success: false, message: error.message }

  revalidatePath(`/dashboard/projects/${projectId}/billing`)
  return { success: true, message: 'Bill created successfully.' }
}

export async function updateBillStatus(formData: FormData, billId: string, projectId: string) {
  const supabase = await createClient()

  // This handles the transition to "Certified" or "Paid"
  const status = formData.get('status') as string
  const certified_amount = formData.get('certified_amount') ? Number(formData.get('certified_amount')) : null
  const payment_date = formData.get('payment_date') as string || null

  const updates: any = { status }
  if (certified_amount) updates.certified_amount = certified_amount
  if (payment_date) updates.payment_date = payment_date

  const { error } = await supabase
    .from('bill_requests')
    .update(updates)
    .eq('id', billId)

  if (error) return { success: false, message: "Update failed" }

  revalidatePath(`/dashboard/projects/${projectId}/billing`)
  return { success: true, message: 'Bill status updated.' }
}