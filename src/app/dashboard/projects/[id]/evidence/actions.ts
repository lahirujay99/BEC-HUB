'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireWriteAccess } from '@/lib/auth-check'

export async function uploadEvidence(formData: FormData, projectId: string) {
  // 1. SECURITY: Verify user is authenticated AND has Write Access
  let user
  try {
    user = await requireWriteAccess(projectId)
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  // 2. Extract Metadata
  const file = formData.get('file') as File
  const displayName = formData.get('display_name') as string
  const category = formData.get('category') as string
  const docDate = formData.get('doc_date') as string
  const refNo = formData.get('ref_no') as string
  const description = formData.get('description') as string

  if (!file || !displayName || !category || !docDate) {
    return { success: false, message: "Missing required fields" }
  }

  // SECURITY: Enforce max file size (25MB) — no MIME restriction per client request
  const MAX_PROJECT_FILE_SIZE = 25 * 1024 * 1024
  if (file.size > MAX_PROJECT_FILE_SIZE) {
    return { success: false, message: 'File size exceeds the 25MB limit.' }
  }

  // 3. Upload File to Storage
  // Logic: project_id / category / timestamp_filename
  const fileExt = file.name.split('.').pop()
  const cleanFileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
  const filePath = `${projectId}/${category}/${cleanFileName}`

  const { error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(filePath, file)

  if (uploadError) {
    console.error("Upload Error:", uploadError)
    return { success: false, message: "Failed to upload file to cloud." }
  }

  // 4. Get the Public URL
  const { data: urlData } = supabase.storage
    .from('project-files')
    .getPublicUrl(filePath)

  // 5. Insert Metadata Record into Database
  const { error: dbError } = await supabase
    .from('project_docs')
    .insert({
      project_id: projectId,
      name: displayName,
      category: category,
      doc_date: docDate,
      reference_no: refNo || null,
      description: description || null,
      file_url: urlData.publicUrl,
      uploaded_by: user.id
    })

  if (dbError) {
    console.error("DB Insert Error:", dbError)
    return { success: false, message: "File uploaded but database record failed." }
  }

  // 6. Refresh
  revalidatePath(`/dashboard/projects/${projectId}/evidence`)
  return { success: true, message: "Document saved successfully." }
}

export async function certifyDocument(formData: FormData, projectId: string, docId: string) {
  // 1. SECURITY: Verify user is authenticated AND has Write Access
  let user
  try {
    user = await requireWriteAccess(projectId)
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  const file = formData.get('file') as File
  if (!file || !docId) {
    return { success: false, message: "Missing required fields" }
  }

  // SECURITY: Enforce max file size (25MB) — no MIME restriction per client request
  const MAX_PROJECT_FILE_SIZE = 25 * 1024 * 1024
  if (file.size > MAX_PROJECT_FILE_SIZE) {
    return { success: false, message: 'File size exceeds the 25MB limit.' }
  }

  // 1.5 Fetch existing document to check for old certified file
  const { data: existingDoc } = await supabase
    .from('project_docs')
    .select('certified_file_url')
    .eq('id', docId)
    .eq('project_id', projectId)
    .single()

  // 1.6 If an old certified file exists, delete it first
  if (existingDoc?.certified_file_url) {
    const oldPath = existingDoc.certified_file_url.split('/project-files/')[1]
    if (oldPath) {
      await supabase.storage.from('project-files').remove([oldPath])
    }
  }

  // 2. Upload File to Storage
  const fileExt = file.name.split('.').pop()
  const cleanFileName = `certified_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
  const filePath = `${projectId}/certified/${cleanFileName}`

  const { error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(filePath, file)

  if (uploadError) {
    console.error("Upload Error:", uploadError)
    return { success: false, message: "Failed to upload certified file to cloud." }
  }

  // 3. Get the Public URL
  const { data: urlData } = supabase.storage
    .from('project-files')
    .getPublicUrl(filePath)

  // 4. Update Metadata Record into Database
  // We use .select() here to ensure the row was actually updated.
  // If RLS blocks the update, no error is thrown but 0 rows are returned.
  const { data: updatedDoc, error: dbError } = await supabase
    .from('project_docs')
    .update({
      status: 'certified',
      certified_file_url: urlData.publicUrl,
      certified_by: user.id,
      certified_at: new Date().toISOString()
    })
    .eq('id', docId)
    .eq('project_id', projectId) // Extra safety
    .select()
    .single()

  if (dbError) {
    console.error("DB Update Error:", dbError)
    return { success: false, message: "File uploaded but database update failed." }
  }

  if (!updatedDoc) {
    return { success: false, message: "Update blocked: You may not have permission to certify this document, or it doesn't exist." }
  }

  // 5. Refresh
  revalidatePath(`/dashboard/projects/${projectId}/evidence`)
  return { success: true, message: "Document certified successfully." }
}

export async function deleteDocument(projectId: string, docId: string) {
  // 1. SECURITY: Verify user is authenticated AND has Write Access
  try {
    await requireWriteAccess(projectId)
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  // 2. Fetch the document to get the file URLs
  const { data: doc, error: fetchError } = await supabase
    .from('project_docs')
    .select('file_url, certified_file_url')
    .eq('id', docId)
    .eq('project_id', projectId)
    .single()

  if (fetchError || !doc) {
    return { success: false, message: "Document not found or access denied." }
  }

  // 3. Extract storage paths from URLs
  // The public URL looks like: https://[project].supabase.co/storage/v1/object/public/project-files/[path]
  const extractPath = (url: string | null) => {
    if (!url) return null
    const parts = url.split('/project-files/')
    return parts.length > 1 ? parts[1] : null
  }

  const pathsToDelete: string[] = []

  const originalPath = extractPath(doc.file_url)
  if (originalPath) pathsToDelete.push(originalPath)

  const certifiedPath = extractPath(doc.certified_file_url)
  if (certifiedPath) pathsToDelete.push(certifiedPath)

  // 4. Delete files from Storage
  if (pathsToDelete.length > 0) {
    const { error: storageError } = await supabase.storage
      .from('project-files')
      .remove(pathsToDelete)

    if (storageError) {
      console.error("Storage Deletion Error:", storageError)
      // We continue anyway to ensure the DB record is deleted
    }
  }

  // 5. Delete the database record
  // Note: RLS DELETE policy on project_docs must allow this
  const { error: deleteError } = await supabase
    .from('project_docs')
    .delete()
    .eq('id', docId)

  if (deleteError) {
    console.error("DB Deletion Error:", deleteError)
    return { success: false, message: "Failed to delete the database record." }
  }

  // 6. Refresh
  revalidatePath(`/dashboard/projects/${projectId}/evidence`)
  return { success: true, message: "Document deleted successfully." }
}
