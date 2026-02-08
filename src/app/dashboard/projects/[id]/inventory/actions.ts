'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'

// We need two actions: 
// 1. Add New Item Type (if it doesn't exist)
// 2. Update Stock (add quantity)

export async function addStock(formData: FormData, projectId: string) {
  // 1. SECURITY: Verify user is authenticated AND is an Editor
  try {
    await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  // 2. Extract Data
  const itemName = formData.get('item_name') as string
  const unit = formData.get('unit') as string // 'meters', 'units'
  const quantityToAdd = Number(formData.get('quantity'))
  const minLevel = Number(formData.get('reorder_level') || 10)

  if (!itemName || !quantityToAdd) {
    return { success: false, message: 'Missing Item Name or Quantity' }
  }

  // 3. Check if Item exists for this project
  const { data: existing } = await supabase
    .from('inventory')
    .select('*')
    .eq('project_id', projectId)
    .eq('item_name', itemName) // Basic match by name
    .single()

  if (existing) {
    // UPDATE existing stock
    const newTotal = Number(existing.quantity_in_stock) + quantityToAdd
    const { error } = await supabase
      .from('inventory')
      .update({ quantity_in_stock: newTotal })
      .eq('id', existing.id)

    if (error) return { success: false, message: 'Failed to update stock.' }

  } else {
    // INSERT new item
    const { error } = await supabase
      .from('inventory')
      .insert({
        project_id: projectId,
        item_name: itemName,
        unit: unit,
        quantity_in_stock: quantityToAdd,
        reorder_level: minLevel
      })

    if (error) return { success: false, message: 'Failed to create new item.' }
  }

  // 4. (Optional) In a real app, you would log this movement to a 'material_log' table here
  // We will skip that for MVP simplicity, but this is where it goes.

  revalidatePath(`/dashboard/projects/${projectId}/inventory`)
  return { success: true, message: `Successfully received ${quantityToAdd} ${unit} of ${itemName}` }
}