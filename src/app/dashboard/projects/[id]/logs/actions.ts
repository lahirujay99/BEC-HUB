'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

// 1. Create a simple Daily Log Entry
export async function createDailyLog(formData: FormData, projectId: string) {
  const supabase = await createClient()
   // 1. Get User
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, message: 'Unauthorized' }

  // 2. Extract Data
  const date = formData.get('date') as string
  const weather = formData.get('weather') as string
  const work_description = formData.get('work_description') as string

  // 3. Attempt Insert
  const { error } = await supabase
    .from('daily_logs')
    .insert({
      project_id: projectId,
      date,
      weather_condition: weather,
      work_description,
      created_by: user.id
    })

  // 4. IMPROVED ERROR LOGGING
  if (error) {
    console.error("LOGGING ERROR:", error) 
    return { success: false, message: `Failed: ${error.message}` }
  }

  revalidatePath(`/dashboard/projects/${projectId}/logs`)
  return { success: true, message: 'Daily log entry created' }
}

// 2. The Complex Action: Record Usage AND Deduct Stock
export async function recordMaterialUsage(logId: string, projectId: string, formData: FormData) {
  const supabase = await createClient()

  const inventoryId = formData.get('inventory_id') as string
  const qtyUsed = Number(formData.get('quantity_used'))

  if (!qtyUsed || qtyUsed <= 0) return { success: false, message: "Invalid quantity" }

  // A. Check current stock first
  const { data: item } = await supabase
    .from('inventory')
    .select('quantity_in_stock')
    .eq('id', inventoryId)
    .single()

  if (!item) return { success: false, message: "Item not found" }
  if (item.quantity_in_stock < qtyUsed) {
    return { success: false, message: `Not enough stock! Available: ${item.quantity_in_stock}` }
  }

  // B. Deduct Stock (Update Inventory)
  const newStock = Number(item.quantity_in_stock) - qtyUsed
  const { error: updateError } = await supabase
    .from('inventory')
    .update({ quantity_in_stock: newStock })
    .eq('id', inventoryId)
  
  if (updateError) return { success: false, message: "Failed to update inventory" }

  // C. Record Usage History
  const { error: logError } = await supabase
    .from('daily_material_usage')
    .insert({
      log_id: logId,
      inventory_id: inventoryId,
      quantity_used: qtyUsed
    })

  if (logError) return { success: false, message: "Stock deducted but usage log failed." }

  revalidatePath(`/dashboard/projects/${projectId}/logs`)
  return { success: true, message: "Material deducted successfully" }
}