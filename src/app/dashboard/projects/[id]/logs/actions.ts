'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'

// 1. Create Daily Log Logic
export async function createDailyLog(formData: FormData, projectId: string) {
  // SECURITY: Verify user is authenticated AND is an Editor
  let user
  try {
    user = await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  const date = formData.get('date') as string
  const weather = formData.get('weather') as string
  const work_description = formData.get('work_description') as string

  const { error } = await supabase
    .from('daily_logs')
    .insert({
      project_id: projectId,
      date,
      weather_condition: weather,
      work_description,
      created_by: user.id
    })

  if (error) {
    console.error("LOG ERROR:", error)
    return { success: false, message: 'Failed to create log' }
  }

  revalidatePath(`/dashboard/projects/${projectId}/logs`)
  return { success: true, message: 'Daily log entry created' }
}

// 2. Material Usage Logic (Deducts stock)
export async function recordMaterialUsage(logId: string, projectId: string, formData: FormData) {
  // SECURITY: Verify user is authenticated AND is an Editor
  try {
    await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  const inventoryId = formData.get('inventory_id') as string
  const qtyUsed = Number(formData.get('quantity_used'))

  if (!qtyUsed || qtyUsed <= 0) return { success: false, message: "Invalid quantity" }

  // A. Check Stock
  const { data: item } = await supabase
    .from('inventory')
    .select('quantity_in_stock')
    .eq('id', inventoryId)
    .single()

  if (!item) return { success: false, message: "Item not found" }
  if (item.quantity_in_stock < qtyUsed) {
    return { success: false, message: `Not enough stock! Available: ${item.quantity_in_stock}` }
  }

  // B. Deduct Stock
  const newStock = Number(item.quantity_in_stock) - qtyUsed
  const { error: updateError } = await supabase
    .from('inventory')
    .update({ quantity_in_stock: newStock })
    .eq('id', inventoryId)

  if (updateError) return { success: false, message: "Failed to update inventory" }

  // C. Record History (Legacy Table + New Transaction Table)

  // 1. Legacy Table (Keep for now to avoid breaking existing daily log views if any)
  const { error: logError } = await supabase
    .from('daily_material_usage')
    .insert({
      log_id: logId,
      inventory_id: inventoryId,
      quantity_used: qtyUsed
    })

  if (logError) return { success: false, message: "Stock deducted but usage log failed." }

  // 2. NEW: Inventory Transaction History
  // We record this as a 'CONSUME' transaction linked to the log
  const { error: txError } = await supabase
    .from('inventory_transactions')
    .insert({
      project_id: projectId,
      inventory_id: inventoryId,
      type: 'CONSUME',
      quantity: qtyUsed,
      reference_number: `Daily Log`,
      reason: `Daily Log Usage (Log ID: ...${logId.slice(-4)})`,
      performed_by: (await requireEditor()).id
    })

  if (txError) {
    console.error("TRANSACTION LOG ERROR:", txError)
    // We don't return false here because the stock WAS deducted, so it's a partial success.
    // But we should probably revert the stock change if this fails in a real transaction.
    // For now, we'll return a warning.
    return { success: true, message: "Material deducted, but history log failed: " + txError.message }
  }

  revalidatePath(`/dashboard/projects/${projectId}/logs`)
  return { success: true, message: "Material deducted successfully" }
}

// 3. Upload Weather Evidence Photo
export async function uploadWeatherEvidence(logId: string, projectId: string, formData: FormData) {
  // SECURITY: Verify user is authenticated AND is an Editor
  let user
  try {
    user = await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  const file = formData.get('file') as File
  const notes = formData.get('notes') as string

  if (!file) return { success: false, message: "No file selected" }

  // 1. Upload to Supabase Storage (Reuse 'project-files' bucket)
  const fileExt = file.name.split('.').pop()
  // Path: project_id / weather / log_id / random_name.jpg
  const filePath = `${projectId}/weather/${logId}/${Date.now()}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(filePath, file)

  if (uploadError) return { success: false, message: "Upload failed: " + uploadError.message }

  // 2. Get URL
  const { data: urlData } = supabase.storage
    .from('project-files')
    .getPublicUrl(filePath)

  // 3. Save to Database
  const { error: dbError } = await supabase
    .from('weather_evidence')
    .insert({
      log_id: logId,
      image_url: urlData.publicUrl,
      notes: notes
    })

  if (dbError) return { success: false, message: "Database insert failed" }

  revalidatePath(`/dashboard/projects/${projectId}/logs`)
  return { success: true, message: "Weather evidence saved" }
}