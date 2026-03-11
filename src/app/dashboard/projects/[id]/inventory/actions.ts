'use server'

import { createClient } from '@/utils/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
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
      .select('quantity_in_stock, boq_node_id')
      .eq('id', inventoryId)
      .single()

    if (!item) throw new Error("Item not found")

    // BOQ Threshold Check for manual Consumption
    if (type === 'CONSUME' && item.boq_node_id) {
       const { data: boq } = await supabase.from('v_revised_boq').select('effective_boq_limit').eq('id', item.boq_node_id).single()
       if (boq) {
           const { data: siblings } = await supabase.from('inventory').select('id').eq('boq_node_id', item.boq_node_id)
           const siblingIds = siblings?.map(i => i.id) || [inventoryId]
           
           const { data: consumptions } = await supabase
               .from('inventory_transactions')
               .select('quantity')
               .in('inventory_id', siblingIds)
               .eq('type', 'CONSUME')
               
           const totalUsed = (consumptions || []).reduce((sum, row) => sum + Number(row.quantity), 0)
           
           if (totalUsed + quantity > boq.effective_boq_limit) {
               throw new Error(`BOQ Limit Exceeded! Max allowed (with wastage): ${boq.effective_boq_limit}. Currently consumed: ${totalUsed}. Adding ${quantity} exceeds limit.`)
           }
       }
    }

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

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to process stock movement."
    return { success: false, message }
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
    const categoryId = formData.get('category_id') as string | null
    const boqNodeId = formData.get('boq_node_id') as string | null

    if (!itemName) return { success: false, message: "Item name required" }

    // Initial Stock Logic: 
    // We create the item with 0 stock, then immediately "RECEIVE" the initial quantity 

    const { data: newItem, error } = await supabase
      .from('inventory')
      .insert({
        project_id: projectId,
        item_name: itemName,
        item_code: itemCode,
        unit: unit,
        quantity_in_stock: 0,
        reorder_level: minLevel,
        category_id: categoryId || null,
        boq_node_id: boqNodeId || null,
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

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create item."
    return { success: false, message }
  }
}

// ------------------------------------------------------------------
// DELETE INVENTORY ITEM
// ------------------------------------------------------------------

export async function deleteItem(inventoryId: string, projectId: string) {
  try {
    await requireEditor()
    const supabase = await createClient()

    // Delete related records first (FK constraints)
    await supabase
      .from('daily_material_usage')
      .delete()
      .eq('inventory_id', inventoryId)

    await supabase
      .from('min_line_items')
      .delete()
      .eq('inventory_id', inventoryId)

    await supabase
      .from('inventory_transactions')
      .delete()
      .eq('inventory_id', inventoryId)

    const { error } = await supabase
      .from('inventory')
      .delete()
      .eq('id', inventoryId)

    if (error) throw error

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return { success: true, message: "Item deleted" }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete item."
    return { success: false, message }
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
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Upload failed."
    return { success: false, message }
  }
}

export type GRNItem = {
  inventoryId?: string
  billQty: number
  actualQty: number
  unitRate?: number
  totalValue?: number
  acCode?: string
  newItemName?: string
  newItemCode?: string
  newItemUnit?: string
}

export type MINHeaderData = {
  minNumber: string
  storeName: string
  requestingSite: string
  costCode: string
  issueDate: string
  mrRef: string
  mrDate: string
  costCentreNo: string
  vehicleNo: string
  nameOfPerson: string
  purpose: string
  evidenceUrl: string
  generatedBy: string
  approvedBy: string
}

export async function bulkReceiveStock(
  projectId: string,
  headerData: MINHeaderData,
  items: GRNItem[]
) {
  const supabase = await createClient()

  try {
    const user = await requireEditor()

    if (!items || items.length === 0) throw new Error("No items to receive")

    // ═══════════════════════════════════════════════════
    // STEP 1: Create Material Issue Note (MIN) Record
    // ═══════════════════════════════════════════════════
    const grandTotal = items.reduce((sum, item) => sum + (item.totalValue || 0), 0)

    const { data: minRecord, error: minError } = await supabase
      .from('material_issue_notes')
      .insert({
        project_id: projectId,
        min_number: headerData.minNumber,
        store_name: headerData.storeName || null,
        requesting_site: headerData.requestingSite || null,
        cost_code: headerData.costCode || null,
        issue_date: headerData.issueDate,
        mr_ref: headerData.mrRef || null,
        mr_date: headerData.mrDate || null,
        cost_centre_no: headerData.costCentreNo || null,
        vehicle_no: headerData.vehicleNo || null,
        name_of_person: headerData.nameOfPerson || null,
        purpose: headerData.purpose || null,
        grand_total: grandTotal,
        evidence_url: headerData.evidenceUrl || null,
        generated_by: headerData.generatedBy || null,
        approved_by: headerData.approvedBy || null,
        status: 'received',
        created_by: user.id,
      })
      .select()
      .single()

    if (minError) throw new Error("Failed to create MIN record: " + minError.message)

    // ═══════════════════════════════════════════════════
    // STEP 2: Fetch categories for auto-categorization
    // ═══════════════════════════════════════════════════
    const { data: allCategories } = await supabase
      .from('inventory_categories')
      .select('id, name, parent_id')
      .eq('project_id', projectId)

    // Build keyword → category mapping for auto-matching
    function findBestCategory(itemName: string): string | null {
      if (!allCategories || allCategories.length === 0) return null

      const name = itemName.toUpperCase()
      const roots = allCategories.filter(c => c.parent_id === null)

      // Category keyword rules (check sub-categories first for deeper match)
      const keywordMap: Record<string, string[]> = {
        // Pipes
        'PVC Pipes': ['PVC PIPE', 'UPVC PIPE', 'PVC PRESSURE'],
        'PE Pipes': ['PE PIPE', 'HDPE PIPE', 'PE 100', 'SDR'],
        'DI Pipes': ['DI PIPE', 'DUCTILE IRON', 'D.I. PIPE'],
        'GI Pipes': ['GI PIPE', 'GALVANIZED', 'G.I. PIPE'],
        'uPVC Pipes': ['UPVC', 'U-PVC'],
        // Fittings
        'PVC Fittings': ['PVC ELBOW', 'PVC TEE', 'PVC BEND', 'PVC SOCKET', 'PVC COUPLING', 'PVC REDUCER', 'PVC EQUAL', 'PVC END'],
        'PE Fittings': ['PE ELBOW', 'PE TEE', 'PE BEND', 'PE COUPLER', 'PE COUPLING', 'PE REDUCER', 'PE FLANGE', 'ELECTROFUSION', 'BUTT FUSION'],
        'DI Fittings': ['DI ELBOW', 'DI TEE', 'DI BEND', 'DI FLANGE', 'D.I. ELBOW'],
        'GI Fittings': ['GI ELBOW', 'GI TEE', 'GI NIPPLE', 'GI UNION', 'G.I. ELBOW'],
        // Valves
        'Gate Valves': ['GATE VALVE', 'GATE V/V', 'SLUICE VALVE'],
        'Air Valves': ['AIR VALVE', 'AIR RELEASE'],
        'NRVs': ['NRV', 'NON RETURN', 'CHECK VALVE'],
        'Butterfly Valves': ['BUTTERFLY VALVE', 'B/FLY'],
        'Sluice Valves': ['SLUICE VALVE'],
        // Others
        'Cement': ['CEMENT', 'OPC'],
        'Aggregates': ['METAL', 'AGGREGATE', 'GRAVEL', 'CHIPS'],
        'Sand': ['SAND', 'RIVER SAND'],
        'Steel': ['STEEL', 'REBAR', 'TOR STEEL', 'BINDING WIRE'],
        'Water Meters': ['WATER METER', 'METER 15MM', 'METER 20MM'],
        'Meter Boxes': ['METER BOX'],
        'Bolts & Nuts': ['BOLT', 'NUT', 'WASHER', 'SCREW'],
        'Clamps': ['CLAMP', 'REPAIR CLAMP', 'SADDLE CLAMP'],
        'Gaskets': ['GASKET', 'RUBBER RING', 'O-RING'],
      }

      // Try to match sub-category first (gives the deepest, most specific match)
      for (const [subCatName, keywords] of Object.entries(keywordMap)) {
        if (keywords.some(kw => name.includes(kw))) {
          const subCat = allCategories.find(c => c.name === subCatName && c.parent_id !== null)
          if (subCat) return subCat.id
        }
      }

      // Fallback: match root categories by broad keywords
      const rootKeywords: Record<string, string[]> = {
        'Pipes': ['PIPE'],
        'Fittings': ['ELBOW', 'TEE', 'BEND', 'REDUCER', 'COUPLING', 'FLANGE', 'ADAPTOR', 'SOCKET', 'END CAP', 'SADDLE'],
        'Valves': ['VALVE'],
        'Civil Materials': ['CEMENT', 'SAND', 'METAL', 'AGGREGATE', 'BRICK', 'BLOCK', 'STEEL'],
        'Chemicals': ['CHLORINE', 'PAC', 'ALUM', 'CHEMICAL'],
        'Hardware': ['BOLT', 'NUT', 'CLAMP', 'GASKET', 'TOOL', 'TAPE'],
        'Meters & Accessories': ['METER'],
        'Electrical': ['CABLE', 'WIRE', 'SWITCH', 'MOTOR', 'PANEL'],
      }

      for (const [rootName, keywords] of Object.entries(rootKeywords)) {
        if (keywords.some(kw => name.includes(kw))) {
          const root = roots.find(r => r.name === rootName)
          if (root) return root.id
        }
      }

      return null
    }

    // ═══════════════════════════════════════════════════
    // STEP 3: Process Each Line Item
    // ═══════════════════════════════════════════════════
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      let targetInventoryId = item.inventoryId

      // 3a. Handle New Item Creation (with auto-categorization)
      if (!targetInventoryId && item.newItemName) {
        const categoryId = findBestCategory(item.newItemName)

        const { data: newItem, error: createError } = await supabase
          .from('inventory')
          .insert({
            project_id: projectId,
            item_name: item.newItemName,
            item_code: item.newItemCode || `NEW-${Date.now()}`,
            unit: item.newItemUnit || 'Units',
            quantity_in_stock: 0,
            reorder_level: 10,
            last_unit_rate: item.unitRate || null,
            category_id: categoryId,
          })
          .select()
          .single()

        if (createError) throw new Error(`Failed to create item ${item.newItemName}: ${createError.message}`)
        targetInventoryId = newItem.id
      }

      if (!targetInventoryId) continue

      // 2b. Create MIN Line Item record
      const lineTotal = item.totalValue || ((item.actualQty || 0) * (item.unitRate || 0))

      // Fetch inventory item name for the line item description
      const { data: invItem } = await supabase
        .from('inventory')
        .select('item_name, item_code, unit, quantity_in_stock')
        .eq('id', targetInventoryId)
        .single()

      if (!invItem) continue

      await supabase.from('min_line_items').insert({
        min_id: minRecord.id,
        inventory_id: targetInventoryId,
        sl_no: i + 1,
        item_code: item.newItemCode || invItem.item_code || null,
        item_description: item.newItemName || invItem.item_name,
        unit: item.newItemUnit || invItem.unit,
        quantity_issued: item.billQty || item.actualQty,
        quantity_received: item.actualQty,
        unit_rate: item.unitRate || null,
        total_value: lineTotal || null,
        ac_code: item.acCode || null,
        is_new_item: !item.inventoryId,
      })

      // 2c. Update Inventory stock + last_unit_rate
      const newStock = Number(invItem.quantity_in_stock) + item.actualQty

      await supabase
        .from('inventory')
        .update({
          quantity_in_stock: newStock,
          ...(item.unitRate ? { last_unit_rate: item.unitRate } : {}),
        })
        .eq('id', targetInventoryId)

      // 2d. Create Transaction Record (linked to MIN)
      await supabase.from('inventory_transactions').insert({
        project_id: projectId,
        inventory_id: targetInventoryId,
        type: 'RECEIVE',
        quantity: item.actualQty,
        reference_number: headerData.minNumber,
        min_number: headerData.minNumber,
        min_id: minRecord.id,
        vehicle_no: headerData.vehicleNo,
        issued_from: headerData.storeName || headerData.requestingSite,
        bill_quantity: item.billQty,
        evidence_url: headerData.evidenceUrl,
        unit_rate: item.unitRate || null,
        line_total: lineTotal || null,
        reason: `MIN Receipt (${headerData.storeName || 'Store'})`,
        performed_by: user.id,
      })
    }

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return {
      success: true,
      message: `Successfully received ${items.length} items via MIN ${headerData.minNumber}`,
      minId: minRecord.id,
    }

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to receive stock."
    return { success: false, message }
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
// MIN (Material Issue Note) CRUD
// ------------------------------------------------------------------

export async function deleteMin(minId: string, projectId: string) {
  try {
    await requireEditor()
    const supabase = await createClient()

    // Create an Admin client to bypass RLS and force-delete systemic records
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // 1. Fetch line items first so we know what to revert/delete
    const { data: lineItems } = await supabase
      .from('min_line_items')
      .select('inventory_id, quantity_received, is_new_item')
      .eq('min_id', minId)

    // 2. Fetch and detach/delete inventory_transactions associated with this MIN
    // Supabase RLS silently ignores deletes if you don't have permission, which causes the FK constraint
    // to fail when deleting the MIN.
    const { data: txs } = await supabase
      .from('inventory_transactions')
      .select('id')
      .eq('min_id', minId)

    if (txs && txs.length > 0) {
      const txIds = txs.map(t => t.id)

      // Detach the MIN reference to satisfy foreign key constraints before deleting MIN
      await supabaseAdmin
        .from('inventory_transactions')
        .update({ min_id: null, reason: 'MIN Deleted - Orphaned Transaction' })
        .in('id', txIds)

      // Try to delete them (will silently be ignored if RLS prevents audit deletion for user, but we use admin so it will delete)
      await supabaseAdmin
        .from('inventory_transactions')
        .delete()
        .in('id', txIds)
    }

    // 3. Delete min_line_items
    const { error: lineError } = await supabaseAdmin
      .from('min_line_items')
      .delete()
      .eq('min_id', minId)

    if (lineError) throw new Error(`Failed to delete line items: ${lineError.message}`)

    // 4. Delete material_issue_notes record itself
    const { error } = await supabaseAdmin
      .from('material_issue_notes')
      .delete()
      .eq('id', minId)

    if (error) throw error

    // 5. Revert inventory quantities / optionally delete ghost items NOW that all transactions are cleared
    if (lineItems && lineItems.length > 0) {
      for (const item of lineItems) {
        if (!item.inventory_id || !item.quantity_received) continue

        // Get current stock
        const { data: invItem } = await supabase
          .from('inventory')
          .select('quantity_in_stock')
          .eq('id', item.inventory_id)
          .single()

        if (invItem) {
          const newStock = Math.max(0, Number(invItem.quantity_in_stock) - Number(item.quantity_received))

          if (newStock === 0 && item.is_new_item) {
            // If this item was created SPECIFICALLY for this MIN and now has 0 stock,
            // we completely delete the inventory item to avoid "ghost items".
            // Since the transaction was just deleted above, the inventory_id FK is free.
            await supabaseAdmin
              .from('inventory')
              .delete()
              .eq('id', item.inventory_id)
          } else {
            // Otherwise, just revert the stock quantity
            await supabase
              .from('inventory')
              .update({ quantity_in_stock: newStock })
              .eq('id', item.inventory_id)
          }
        }
      }
    }

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    revalidatePath(`/dashboard/projects/${projectId}/inventory/mins`)
    return { success: true, message: "Material Issue Note deleted successfully" }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete MIN"
    return { success: false, message }
  }
}


export async function getMinList(projectId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('material_issue_notes')
    .select(`
      *,
      min_line_items(id)
    `)
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error("MIN LIST ERROR:", error)
    return []
  }

  return data
}

export async function getMinDetail(minId: string) {
  const supabase = await createClient()

  const { data: min, error: minError } = await supabase
    .from('material_issue_notes')
    .select('*')
    .eq('id', minId)
    .single()

  if (minError || !min) {
    return null
  }

  const { data: lineItems, error: lineError } = await supabase
    .from('min_line_items')
    .select(`
      *,
      inventory:inventory_id (item_name, item_code, unit, quantity_in_stock)
    `)
    .eq('min_id', minId)
    .order('sl_no', { ascending: true })

  if (lineError) {
    console.error("MIN LINE ITEMS ERROR:", lineError)
  }

  return {
    ...min,
    line_items: lineItems || []
  }
}

export async function updateMinStatus(
  minId: string,
  projectId: string,
  status: 'received' | 'verified' | 'disputed',
  notes?: string
) {
  try {
    await requireEditor()
    const supabase = await createClient()

    const { error } = await supabase
      .from('material_issue_notes')
      .update({
        status,
        notes: notes || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', minId)

    if (error) throw error

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return { success: true, message: `MIN status updated to ${status}` }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update MIN status."
    return { success: false, message }
  }
}

export async function returnToStore(
  projectId: string,
  returnData: {
    returnNoteNo: string
    storeName: string
    vehicleNo: string
    reason: string
  },
  items: { inventoryId: string; quantity: number }[]
) {
  const supabase = await createClient()

  try {
    const user = await requireEditor()

    if (!items || items.length === 0) throw new Error("No items to return")

    for (const item of items) {
      // 1. Check stock
      const { data: currentItem } = await supabase
        .from('inventory')
        .select('quantity_in_stock')
        .eq('id', item.inventoryId)
        .single()

      if (!currentItem) continue
      const currentStock = Number(currentItem.quantity_in_stock)
      if (currentStock < item.quantity) {
        throw new Error(`Insufficient stock to return. Available: ${currentStock}`)
      }

      // 2. Deduct stock
      await supabase
        .from('inventory')
        .update({ quantity_in_stock: currentStock - item.quantity })
        .eq('id', item.inventoryId)

      // 3. Record transaction
      await supabase.from('inventory_transactions').insert({
        project_id: projectId,
        inventory_id: item.inventoryId,
        type: 'RETURN',
        quantity: item.quantity,
        reference_number: returnData.returnNoteNo,
        vehicle_no: returnData.vehicleNo,
        issued_from: returnData.storeName,
        reason: `Return to Store: ${returnData.reason}`,
        performed_by: user.id,
      })
    }

    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
    return { success: true, message: `Successfully returned ${items.length} items to ${returnData.storeName}` }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to return stock."
    return { success: false, message }
  }
}

// ------------------------------------------------------------------
// REPORTING & RECONCILIATION
// ------------------------------------------------------------------

export async function getReconciliationReport(
  projectId: string,
  startDate: string,
  endDate: string
) {
  const supabase = await createClient()

  // 1. Fetch All Items (including new value columns)
  const { data: items } = await supabase
    .from('inventory')
    .select('*')
    .eq('project_id', projectId)
    .order('item_name')

  if (!items) return []

  // 2. Fetch All Transactions
  const { data: transactions } = await supabase
    .from('inventory_transactions')
    .select('*')
    .eq('project_id', projectId)

  if (!transactions) return []

  // 3. Aggregate Data (with value tracking)
  const reportData = items.map(item => {
    const itemTx = transactions.filter(t => t.inventory_id === item.id)
    const rate = Number(item.last_unit_rate) || 0

    // Opening Balance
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
    let receivedValue = 0
    let consumedValue = 0

    const rangeTx = itemTx.filter(t => {
      const d = new Date(t.created_at).toISOString().split('T')[0]
      return d >= startDate && d <= endDate
    })

    rangeTx.forEach(t => {
      const qty = Number(t.quantity)
      const txRate = Number(t.unit_rate) || rate
      if (t.type === 'RECEIVE' || t.type === 'RETURN') {
        received += qty
        receivedValue += qty * txRate
      }
      if (t.type === 'CONSUME') {
        consumed += qty
        consumedValue += qty * txRate
      }
      if (t.type === 'ADJUST') adjusted += qty
    })

    const closingStock = openingStock + received - consumed - adjusted
    const openingValue = openingStock * rate
    const closingValue = closingStock * rate

    return {
      id: item.id,
      item_code: item.item_code,
      item_name: item.item_name,
      unit: item.unit,
      category: item.category,
      openingStock,
      received,
      consumed,
      adjusted,
      closingStock,
      rate,
      openingValue,
      receivedValue,
      consumedValue,
      closingValue,
    }
  })

  return reportData
}

// ------------------------------------------------------------------
// DATA REPAIR UTILITIES
// ------------------------------------------------------------------

export async function repairLogDates(projectId: string) {
  const supabase = await createClient()

  // Find CONSUME transactions that might have wrong dates (generic 'Daily Log' or missing date fix)
  // We look for 'Daily Log' in reference.
  const { data: transactions } = await supabase
    .from('inventory_transactions')
    .select('*')
    .eq('project_id', projectId)
    .eq('type', 'CONSUME')
    .ilike('reference_number', 'Daily Log%')

  if (!transactions || transactions.length === 0) return { count: 0 }

  let fixedCount = 0

  for (const tx of transactions) {
    let logDateToUse: Date | null = null

    // Strategy 2: Parse Log ID from reason string (Primary Robust Strategy)
    // Reason format: "Daily Log Usage (Log ID: ...abcd)"
    if (tx.reason && tx.reason.includes('Log ID: ...')) {
      try {
        // Extract last 4 chars
        const parts = tx.reason.split('Log ID: ...')
        if (parts.length > 1) {
          const last4 = parts[1].replace(')', '').trim()
          if (last4.length === 4) {
            const { data: logs } = await supabase
              .from('daily_logs')
              .select('date')
              .like('id', `%${last4}`)
              .eq('project_id', projectId)
              .limit(1)

            if (logs && logs.length > 0 && logs[0].date) {
              logDateToUse = new Date(logs[0].date)
            }
          }
        }
      } catch (e) {
        console.error("Error parsing log ID stub", e)
      }
    }

    if (logDateToUse) {
      const logDate = logDateToUse // TypeScript knows it's Date here

      // Allow TZ offset correction? 
      // If logDate is "2026-02-16" (UTC midnight), and we want to keep the time of the transaction:
      const originalTxDate = new Date(tx.created_at)

      // Create a new date object from Log Date but set hours from Tx Date
      // We need to be careful with UTC.
      // logDate (from DB date column) usually parses as UTC midnight.
      // originalTxDate is UTC.

      // We want the resulting ISO string to represent the Log Day.
      // If we just copy hours:
      const newDate = new Date(logDate)
      newDate.setHours(originalTxDate.getHours(), originalTxDate.getMinutes(), originalTxDate.getSeconds())

      // Format for Reference string
      const dateStr = logDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      const newRef = `Daily Log (${dateStr})`

      // Check if we need to update
      // We strictly check if the DAY matches.
      const isSameDay = originalTxDate.getDate() === newDate.getDate() &&
        originalTxDate.getMonth() === newDate.getMonth()

      // If Ref text is old OR Date is wrong (different day)
      if (tx.reference_number !== newRef || !isSameDay) {
        await supabase
          .from('inventory_transactions')
          .update({
            created_at: newDate.toISOString(),
            reference_number: newRef
          })
          .eq('id', tx.id)
        fixedCount++
      }
    }
  }

  if (fixedCount > 0) {
    revalidatePath(`/dashboard/projects/${projectId}/inventory`)
  }

  return { count: fixedCount }
}