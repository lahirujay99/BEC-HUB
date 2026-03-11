'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'
import { logAuditAction } from '@/lib/audit'
import { createNotification } from '@/lib/actions/notifications'

const revalidate = (projectId: string) =>
  revalidatePath(`/dashboard/projects/${projectId}/logs`)

// ═══════════════════════════════════════════════
// 1. CREATE Daily Log (with structured fields)
// ═══════════════════════════════════════════════
export async function createDailyLog(formData: FormData, projectId: string) {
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
  const activity_type = formData.get('activity_type') as string | null
  const section_chainage = formData.get('section_chainage') as string | null
  const progress_pct = formData.get('progress_percentage') as string | null

  const { error } = await supabase
    .from('daily_logs')
    .insert({
      project_id: projectId,
      date,
      weather_condition: weather,
      work_description,
      activity_type: activity_type || null,
      section_chainage: section_chainage || null,
      progress_percentage: progress_pct ? Number(progress_pct) : null,
      created_by: user.id
    })

  if (error) {
    console.error("LOG ERROR:", error)
    return { success: false, message: 'Failed to create log' }
  }

  // 1.5 Handle @mentions in work_description
  if (work_description.includes('@')) {
    // Extract all potential names after @ symbol
    const mentionRegex = /@([a-zA-Z0-9_ ]+)(?=\s|$)/g
    const matches = Array.from(work_description.matchAll(mentionRegex)).map(m => m[1].trim())

    if (matches.length > 0) {
      // Find matching profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('full_name', matches)

      if (profiles && profiles.length > 0) {
        // Fetch project name for context
        const { data: project } = await supabase.from('projects').select('name').eq('id', projectId).single()
        const pName = project?.name || 'a project'

        // Create a notification for each mentioned user
        const notificationPromises = profiles.map(profile =>
          createNotification(
            profile.id,
            'You were mentioned',
            `${user.email?.split('@')[0] || 'Someone'} mentioned you in a daily log for ${pName}.`,
            'daily_log',
            projectId,
            `/dashboard/projects/${projectId}/logs`
          )
        )
        await Promise.all(notificationPromises)
      }
    }
  }

  await logAuditAction({
    action: 'CREATE',
    entityType: 'daily_log',
    entityId: projectId,
    changes: { date }
  })

  revalidate(projectId)
  return { success: true, message: 'Daily log entry created' }
}

// ═══════════════════════════════════════════════
// 1b. UPDATE Daily Log
// ═══════════════════════════════════════════════
export async function updateDailyLog(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const weather = formData.get('weather') as string
  const work_description = formData.get('work_description') as string
  const activity_type = formData.get('activity_type') as string | null
  const section_chainage = formData.get('section_chainage') as string | null
  const progress_pct = formData.get('progress_percentage') as string | null

  const { error } = await supabase
    .from('daily_logs')
    .update({
      weather_condition: weather,
      work_description,
      activity_type: activity_type || null,
      section_chainage: section_chainage || null,
      progress_percentage: progress_pct ? Number(progress_pct) : null,
    })
    .eq('id', logId)

  if (error) {
    console.error("UPDATE ERROR:", error)
    return { success: false, message: 'Failed to update log' }
  }

  // 1.5b Handle @mentions in work_description on update
  if (work_description.includes('@')) {
    const mentionRegex = /@([a-zA-Z0-9_ ]+)(?=\s|$)/g
    const matches = Array.from(work_description.matchAll(mentionRegex)).map(m => m[1].trim())

    if (matches.length > 0) {
      // Use case-insensitive partial matching instead of exact match
      const orFilter = matches.map(m => `full_name.ilike.%${m}%`).join(',')
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .or(orFilter)

      if (profiles && profiles.length > 0) {
        // Fetch project name for context and user for sender name
        const [{ data: project }, user] = await Promise.all([
          supabase.from('projects').select('name').eq('id', projectId).single(),
          requireEditor() // safe because it was already called above
        ])
        const pName = project?.name || 'a project'

        // Create notifications
        const notificationPromises = profiles.map(profile =>
          createNotification(
            profile.id,
            'You were mentioned',
            `${user.email?.split('@')[0] || 'Someone'} mentioned you in a daily log for ${pName}.`,
            'daily_log',
            projectId,
            `/dashboard/projects/${projectId}/logs`
          )
        )
        await Promise.all(notificationPromises)
      }
    }
  }

  await logAuditAction({
    action: 'UPDATE',
    entityType: 'daily_log',
    entityId: projectId,
    changes: { logId }
  })

  revalidate(projectId)
  return { success: true, message: 'Log updated successfully' }
}

// ═══════════════════════════════════════════════
// 1c. DELETE Daily Log (cascade deletes children)
// ═══════════════════════════════════════════════
export async function deleteDailyLog(logId: string, projectId: string) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  // --- NEW: Handle Inventory Stock Reversion ---
  // 1. Find all materials used in this log
  const { data: usages } = await supabase
    .from('daily_material_usage')
    .select('inventory_id, quantity_used')
    .eq('log_id', logId)

  if (usages && usages.length > 0) {
    for (const usage of usages) {
      // 2. Fetch current stock for each item
      const { data: item } = await supabase
        .from('inventory')
        .select('quantity_in_stock')
        .eq('id', usage.inventory_id)
        .single()

      if (item) {
        // 3. Add the quantity back to stock
        const revertedStock = Number(item.quantity_in_stock) + Number(usage.quantity_used)
        await supabase
          .from('inventory')
          .update({ quantity_in_stock: revertedStock })
          .eq('id', usage.inventory_id)
      }
    }

    // 4. Delete the associated inventory_transactions
    // Since we wrote reason as `Daily Log Usage (Log ID: ...${...})`, we can match by logId
    // Alternatively, we can use a string match on the reason or reference_number
    await supabase
      .from('inventory_transactions')
      .delete()
      .like('reason', `%${logId.slice(-4)}%`)
      .eq('project_id', projectId)

    // 5. Delete the daily_material_usage records for this log explicitly
    await supabase
      .from('daily_material_usage')
      .delete()
      .eq('log_id', logId)
  }
  // --- END NEW ---

  // 6. Delete the main daily_logs record (should cascade delete other children if FKs are set)
  const { error } = await supabase
    .from('daily_logs')
    .delete()
    .eq('id', logId)

  if (error) {
    console.error("DELETE ERROR:", error)
    return { success: false, message: 'Failed to delete log' }
  }

  await logAuditAction({
    action: 'DELETE',
    entityType: 'daily_log',
    entityId: projectId,
  })

  revalidate(projectId)
  return { success: true, message: 'Log deleted successfully' }
}

// ═══════════════════════════════════════════════
// 2. Material Usage (unchanged logic)
// ═══════════════════════════════════════════════
export async function recordMaterialUsage(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const inventoryId = formData.get('inventory_id') as string
  const qtyUsed = Number(formData.get('quantity_used'))

  if (!qtyUsed || qtyUsed <= 0) return { success: false, message: "Invalid quantity" }

  // A. Check Stock & BOQ Limits
  const { data: item } = await supabase
    .from('inventory')
    .select('quantity_in_stock, boq_node_id, item_name')
    .eq('id', inventoryId)
    .single()

  if (!item) return { success: false, message: "Item not found" }
  if (item.quantity_in_stock < qtyUsed) {
    return { success: false, message: `Not enough stock! Available: ${item.quantity_in_stock}` }
  }

  // A.2 Check BOQ Threshold if linked
  if (item.boq_node_id) {
    const { data: boq } = await supabase
      .from('v_revised_boq')
      .select('effective_boq_limit')
      .eq('id', item.boq_node_id)
      .single()

    if (boq) {
      const { data: siblingInventory } = await supabase
        .from('inventory')
        .select('id')
        .eq('boq_node_id', item.boq_node_id)
        
      const siblingIds = siblingInventory?.map(i => i.id) || [inventoryId]
      
      const { data: usages } = await supabase
        .from('inventory_transactions')
        .select('quantity')
        .in('inventory_id', siblingIds)
        .eq('type', 'CONSUME')
        
      const totalUsed = (usages || []).reduce((sum, row) => sum + Number(row.quantity), 0)
      
      if ((totalUsed + qtyUsed) > boq.effective_boq_limit) {
         return { 
           success: false, 
           message: `BOQ Limit Exceeded! Max allowed (with wastage): ${boq.effective_boq_limit}. Currently used: ${totalUsed}. Adding ${qtyUsed} exceeds limit.` 
         }
      }
    }
  }

  // B. Deduct Stock
  const newStock = Number(item.quantity_in_stock) - qtyUsed
  const { error: updateError } = await supabase
    .from('inventory')
    .update({ quantity_in_stock: newStock })
    .eq('id', inventoryId)

  if (updateError) return { success: false, message: "Failed to update inventory" }

  // C. Record in legacy table
  const { error: logError } = await supabase
    .from('daily_material_usage')
    .insert({
      log_id: logId,
      inventory_id: inventoryId,
      quantity_used: qtyUsed
    })

  if (logError) return { success: false, message: "Stock deducted but usage log failed." }

  // D. Fetch log date for reference
  const { data: logData } = await supabase
    .from('daily_logs')
    .select('date')
    .eq('id', logId)
    .single()

  const logDateStr = logData?.date
    ? new Date(logData.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Unknown Date'

  // E. New transaction history record
  const { error: txError } = await supabase
    .from('inventory_transactions')
    .insert({
      project_id: projectId,
      inventory_id: inventoryId,
      type: 'CONSUME',
      quantity: qtyUsed,
      reference_number: `Daily Log (${logDateStr})`,
      reason: `Daily Log Usage (Log ID: ...${logId.slice(-4)})`,
      performed_by: (await requireEditor()).id
    })

  if (txError) {
    console.error("TRANSACTION LOG ERROR:", txError)
    return { success: true, message: "Material deducted, but history log failed: " + txError.message }
  }

  revalidate(projectId)
  return { success: true, message: "Material deducted successfully" }
}

// ═══════════════════════════════════════════════
// 3. Upload Weather Evidence Photo (unchanged)
// ═══════════════════════════════════════════════
export async function uploadWeatherEvidence(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const file = formData.get('file') as File
  const notes = formData.get('notes') as string

  if (!file) return { success: false, message: "No file selected" }

  const fileExt = file.name.split('.').pop()
  const filePath = `${projectId}/weather/${logId}/${Date.now()}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(filePath, file)

  if (uploadError) return { success: false, message: "Upload failed: " + uploadError.message }

  const { data: urlData } = supabase.storage
    .from('project-files')
    .getPublicUrl(filePath)

  const { error: dbError } = await supabase
    .from('weather_evidence')
    .insert({
      log_id: logId,
      image_url: urlData.publicUrl,
      notes: notes
    })

  if (dbError) return { success: false, message: "Database insert failed" }

  revalidate(projectId)
  return { success: true, message: "Weather evidence saved" }
}

// ═══════════════════════════════════════════════
// 4. LABOUR Tracking
// ═══════════════════════════════════════════════
export async function addLabourEntry(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const category = formData.get('category') as string
  const count = Number(formData.get('count'))

  if (!category || !count || count <= 0) {
    return { success: false, message: "Invalid category or count" }
  }

  const { error } = await supabase
    .from('daily_labour')
    .insert({ log_id: logId, category, count })

  if (error) {
    console.error("LABOUR ERROR:", error)
    return { success: false, message: 'Failed to add labour entry' }
  }

  revalidate(projectId)
  return { success: true, message: 'Labour entry added' }
}

export async function deleteLabourEntry(entryId: string, projectId: string) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const { error } = await supabase
    .from('daily_labour')
    .delete()
    .eq('id', entryId)

  if (error) return { success: false, message: 'Failed to delete entry' }

  revalidate(projectId)
  return { success: true, message: 'Labour entry removed' }
}

// ═══════════════════════════════════════════════
// 5. EQUIPMENT Tracking
// ═══════════════════════════════════════════════
export async function addEquipmentEntry(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const equipment_name = formData.get('equipment_name') as string
  const hours_worked = Number(formData.get('hours_worked'))
  const remarks = formData.get('remarks') as string | null

  if (!equipment_name) {
    return { success: false, message: "Equipment name is required" }
  }

  const { error } = await supabase
    .from('daily_equipment')
    .insert({
      log_id: logId,
      equipment_name,
      hours_worked: hours_worked || 0,
      remarks: remarks || null,
    })

  if (error) {
    console.error("EQUIPMENT ERROR:", error)
    return { success: false, message: 'Failed to add equipment entry' }
  }

  revalidate(projectId)
  return { success: true, message: 'Equipment entry added' }
}

export async function deleteEquipmentEntry(entryId: string, projectId: string) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const { error } = await supabase
    .from('daily_equipment')
    .delete()
    .eq('id', entryId)

  if (error) return { success: false, message: 'Failed to delete entry' }

  revalidate(projectId)
  return { success: true, message: 'Equipment entry removed' }
}

// ═══════════════════════════════════════════════
// 6. VISITOR / INSPECTION Tracking
// ═══════════════════════════════════════════════
export async function addVisitorEntry(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const visitor_name = formData.get('visitor_name') as string
  const designation = formData.get('designation') as string | null
  const purpose = formData.get('purpose') as string | null
  const remarks = formData.get('remarks') as string | null

  if (!visitor_name) {
    return { success: false, message: "Visitor name is required" }
  }

  const { error } = await supabase
    .from('daily_visitors')
    .insert({
      log_id: logId,
      visitor_name,
      designation: designation || null,
      purpose: purpose || null,
      remarks: remarks || null,
    })

  if (error) {
    console.error("VISITOR ERROR:", error)
    return { success: false, message: 'Failed to add visitor entry' }
  }

  revalidate(projectId)
  return { success: true, message: 'Visitor entry added' }
}

export async function deleteVisitorEntry(entryId: string, projectId: string) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const { error } = await supabase
    .from('daily_visitors')
    .delete()
    .eq('id', entryId)

  if (error) return { success: false, message: 'Failed to delete entry' }

  revalidate(projectId)
  return { success: true, message: 'Visitor entry removed' }
}

// ═══════════════════════════════════════════════
// 7. DPR (Daily Progress Report) Uploads
// ═══════════════════════════════════════════════
export async function uploadDprDocument(logId: string, projectId: string, formData: FormData) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  const file = formData.get('file') as File
  if (!file) return { success: false, message: "No file selected" }

  const fileExt = file.name.split('.').pop()
  const fileName = file.name
  const fileType = file.type

  // Store in existing project-files bucket under a dedicated dpr_scans path
  const filePath = `${projectId}/dpr_scans/${logId}/${Date.now()}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(filePath, file)

  if (uploadError) return { success: false, message: "Upload failed: " + uploadError.message }

  const { data: urlData } = supabase.storage
    .from('project-files')
    .getPublicUrl(filePath)

  // Get current user id
  const { data: { user } } = await supabase.auth.getUser()

  const { error: dbError } = await supabase
    .from('daily_dpr_documents')
    .insert({
      log_id: logId,
      file_url: urlData.publicUrl,
      file_name: fileName,
      file_type: fileType,
      uploaded_by: user?.id
    })

  if (dbError) {
    console.error("DPR DB ERROR:", dbError)
    return { success: false, message: "Database insert failed" }
  }

  revalidate(projectId)
  return { success: true, message: "DPR Document saved successfully" }
}

export async function deleteDprDocument(documentId: string, projectId: string, fileUrl: string) {
  try {
    await requireEditor()
  } catch (error: unknown) {
    return { success: false, message: (error as Error).message }
  }

  const supabase = await createClient()

  // 1. Delete DB Record
  const { error: dbError } = await supabase
    .from('daily_dpr_documents')
    .delete()
    .eq('id', documentId)

  if (dbError) return { success: false, message: 'Failed to delete record' }

  // 2. Extract path from URL to delete from Storage
  // The public URL looks like: https://[project-ref].supabase.co/storage/v1/object/public/project-files/[projectId]/dpr_scans/[logId]/[timestamp].[ext]
  try {
    const urlObj = new URL(fileUrl)
    const pathParts = urlObj.pathname.split('/project-files/')
    if (pathParts.length > 1) {
      const storagePath = decodeURIComponent(pathParts[1])

      const { error: storageError } = await supabase.storage
        .from('project-files')
        .remove([storagePath])

      if (storageError) {
        console.error("Storage delete error:", storageError)
        // We don't fail the request if storage deletion fails, as the DB record is gone.
        // It just leaves an orphaned file.
      }
    }
  } catch (e) {
    console.error("Failed to parse/delete file from storage", e)
  }

  revalidate(projectId)
  return { success: true, message: 'DPR Document removed' }
}
