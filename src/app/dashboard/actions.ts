'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export type ActionResponse = {
  success: boolean
  message: string
}

export async function createProject(formData: FormData): Promise<ActionResponse> {
  const supabase = await createClient()

  // 1. Verify Authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, message: 'Unauthorized' }

  // 2. Extract Data from Form
  // We need to parse numbers correctly from strings
  const contract_no = formData.get('contract_no') as string
  const name = formData.get('name') as string
  const location = formData.get('location') as string
  const award_date = formData.get('award_date') as string
  const duration_days = Number(formData.get('duration_days'))
  const end_date_target = formData.get('end_date_target') as string
  const contract_value = Number(formData.get('contract_value'))
  const contingency_rate = Number(formData.get('contingency_rate') || 10)
  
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

  // 5. Insert Data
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
    status: 'active' // Default status
  })

  if (error) {
    console.error("DB Error:", error)
    return { success: false, message: 'Failed to create project in database.' }
  }

  revalidatePath('/dashboard')
  return { success: true, message: 'Project Contract initialized successfully.' }
}