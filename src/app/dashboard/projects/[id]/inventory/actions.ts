'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'

export async function manageStock(
  projectId: string,
  inventoryId: string,
  type: 'RECEIVE' | 'CONSUME' | 'ADJUST' | 'RETURN',
  formData: FormData
) {
  const supabase = await createClient()

  try {
    // 1. SECURE AUTHORIZATION
    const user = await requireEditor()

    // 2. DATA EXTRACTION
    const quantity = Number(formData.get('quantity'))
    const ref = formData.get('reference_number') as string
    const reason = formData.get('reason') as string

    if (!quantity || quantity <= 0) throw new Error("Invalid quantity")

    // 3. ATOMIC TRANSACTION (simulated via sequential calls)
    // First: Fetch current stock snapshot
    const { data: item } = await supabase
      .from('inventory')
      .select('quantity_in_stock')
      .eq('id', inventoryId)
      .single()

    if (!item) throw new Error("Item not found")

    // Determine New Stock Count
    let newQuantity = Number(item.quantity_in_stock)
    if (type === 'RECEIVE' || type === 'RETURN') newQuantity += quantity
    if (type === 'CONSUME' || type === 'ADJUST') newQuantity -= quantity

    if (newQuantity < 0) throw new Error("Insufficient stock for this action.")

    // 4. DATABASE UPDATES

    // Update snapshot
    const { error: snapError } = await supabase
      .from('inventory')
      .update({ quantity_in_stock: newQuantity })
      .eq('id', inventoryId)

    if (snapError) throw snapError

    // Record Ledger/History
    const { error: logError } = await supabase
      .from('inventory_transactions')
      .insert({
        project_id: projectId,
        inventory_id: inventoryId,
        type,
        quantity,
        reference_number: ref,
        reason,
        performed_by: user.id
      })

    if (logError) throw logError

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return { success: true, message: `Successfully logged ${type}` }

  } catch (error: any) {
    return { success: false, message: error.message || "Failed to process stock movement." }
  }
}

export async function createItem(formData: FormData, projectId: string) {
  try {
    await requireEditor()
    const supabase = await createClient()

    const itemName = formData.get('item_name') as string
    const itemCode = formData.get('item_code') as string
    const unit = formData.get('unit') as string
    const quantity = Number(formData.get('quantity'))
    const minLevel = Number(formData.get('reorder_level') || 10)

    if (!itemName) return { success: false, message: "Item name required" }

    // Initial Stock Logic: 
    // We create the item with 0 stock, then immediately "RECEIVE" the initial quantity 

    const { data: newItem, error } = await supabase
      .from('inventory')
      .insert({
        project_id: projectId,
        item_name: itemName,
        item_code: itemCode, // Added Item Code
        unit: unit,
        quantity_in_stock: 0,
        reorder_level: minLevel,
      })
      .select()
      .single()

    if (error) throw error

    // If there is initial quantity, log it as a transaction
    if (quantity > 0) {
      const initialForm = new FormData()
      initialForm.append('quantity', quantity.toString())
      initialForm.append('reference_number', 'INITIAL_SETUP')
      initialForm.append('reason', 'Initial Stock Upload')

      await manageStock(projectId, newItem.id, 'RECEIVE', initialForm)
    }

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return { success: true, message: "Item created successfully" }

  } catch (error: any) {
    return { success: false, message: error.message }
  }
}

// ------------------------------------------------------------------
// BULK GRN ACTIONS (Digital Material Issue Note)
// ------------------------------------------------------------------

export async function uploadGRNEvidence(projectId: string, formData: FormData) {
  try {
    await requireEditor()
    const supabase = await createClient()

    const file = formData.get('file') as File
    if (!file) throw new Error("No file uploaded")

    const fileExt = file.name.split('.').pop()
    const fileName = `${projectId}/grn/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('project-files')
      .upload(fileName, file)

    if (uploadError) throw new Error("Upload failed: " + uploadError.message)

    const { data } = supabase.storage.from('project-files').getPublicUrl(fileName)

    return { success: true, url: data.publicUrl }
  } catch (error: any) {
    return { success: false, message: error.message }
  }
}

type GRNItem = {
  inventoryId?: string
  billQty: number
  actualQty: number
  newItemName?: string
  newItemCode?: string
  newItemUnit?: string
}

export async function bulkReceiveStock(
  projectId: string,
  headerData: {
    minNumber: string
    vehicleNo: string
    issuedFrom: string
    evidenceUrl: string
    date: string
  },
  items: GRNItem[]
) {
  const supabase = await createClient()

  try {
    const user = await requireEditor()

    if (!items || items.length === 0) throw new Error("No items to receive")

    for (const item of items) {
      let targetInventoryId = item.inventoryId

      // 1. Handle New Item Creation
      if (!targetInventoryId && item.newItemName) {
        const { data: newItem, error: createError } = await supabase
          .from('inventory')
          .insert({
            project_id: projectId,
            item_name: item.newItemName,
            item_code: item.newItemCode || `NEW-${Date.now()}`,
            unit: item.newItemUnit || 'Units',
            quantity_in_stock: 0,
            reorder_level: 10
          })
          .select()
          .single()

        if (createError) throw new Error(`Failed to create item ${item.newItemName}: ${createError.message}`)
        targetInventoryId = newItem.id
      }

      if (!targetInventoryId) continue; // Should not happen if validation is good

      // 2. Get Current Stock (Fresh fetch)
      const { data: currentItem } = await supabase
        .from('inventory')
        .select('quantity_in_stock')
        .eq('id', targetInventoryId)
        .single()

      if (!currentItem) continue;

      // 3. Update Inventory Table
      const newStock = Number(currentItem.quantity_in_stock) + item.actualQty

      await supabase
        .from('inventory')
        .update({ quantity_in_stock: newStock })
        .eq('id', targetInventoryId)

      // 4. Create Transaction Record
      await supabase.from('inventory_transactions').insert({
        project_id: projectId,
        inventory_id: targetInventoryId,
        type: 'RECEIVE',
        quantity: item.actualQty,

        // Digital GRN Specific Fields
        reference_number: headerData.minNumber,
        min_number: headerData.minNumber,
        vehicle_no: headerData.vehicleNo,
        issued_from: headerData.issuedFrom,
        bill_quantity: item.billQty,
        evidence_url: headerData.evidenceUrl,

        reason: `Bulk GRN Receipt (${headerData.issuedFrom})`,
        performed_by: user.id
      })
    }

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return { success: true, message: `Successfully received ${items.length} items from ${headerData.vehicleNo}` }

  } catch (error: any) {
    return { success: false, message: error.message }
  }
}

export async function getInventoryHistory(inventoryId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('inventory_transactions')
    .select(`
            *,
            profiles:performed_by (full_name)
        `)
    .eq('inventory_id', inventoryId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error("HISTORY FETCH ERROR:", error)
    return [] // Or return error if we change the signature, but for now empty list with log is better than crash
  }

  return data
}

// ------------------------------------------------------------------
// REPORTING & RECONCILIATION
// ------------------------------------------------------------------

export async function getReconciliationReport(
  projectId: string,
  startDate: string, // YYYY-MM-DD
  endDate: string    // YYYY-MM-DD
) {
  const supabase = await createClient()

  // 1. Fetch All Items
  const { data: items } = await supabase
    .from('inventory')
    .select('*')
    .eq('project_id', projectId)
    .order('item_name')

  if (!items) return []

  // 2. Fetch All Transactions (To calc opening/closing)
  // In a large system, we would use a Postgres Function (RPC) for this.
  // For now, we fetch and aggregate in JS.
  const { data: transactions } = await supabase
    .from('inventory_transactions')
    .select('*')
    .eq('project_id', projectId)

  if (!transactions) return []

  // 3. Aggregate Data
  const reportData = items.map(item => {
    const itemTx = transactions.filter(t => t.inventory_id === item.id)

    // Opening Balance: Transactions BEFORE start date
    // Logic: Start with 0. Add/Subtract based on tx type.
    let openingStock = 0
    const preRangeTx = itemTx.filter(t => new Date(t.created_at) < new Date(startDate))

    preRangeTx.forEach(t => {
      const qty = Number(t.quantity)
      if (t.type === 'RECEIVE' || t.type === 'RETURN') openingStock += qty
      if (t.type === 'CONSUME' || t.type === 'ADJUST') openingStock -= qty
    })

    // Range Movements
    let received = 0
    let consumed = 0
    let adjusted = 0

    const rangeTx = itemTx.filter(t => {
      const date = new Date(t.created_at)
      // End date should include the full day, so we compare until next day or just strict comparison if time is handled
      // Simpler: substring comparison YYYY-MM-DD or date object
      const d = date.toISOString().split('T')[0]
      return d >= startDate && d <= endDate
    })

    rangeTx.forEach(t => {
      const qty = Number(t.quantity)
      if (t.type === 'RECEIVE' || t.type === 'RETURN') received += qty
      if (t.type === 'CONSUME') consumed += qty
      if (t.type === 'ADJUST') adjusted += qty // Deductions
    })

    const closingStock = openingStock + received - consumed - adjusted

    return {
      id: item.id,
      item_code: item.item_code,
      item_name: item.item_name,
      unit: item.unit,
      openingStock,
      received,
      consumed,
      adjusted,
      closingStock
    }
  })

  return reportData
}