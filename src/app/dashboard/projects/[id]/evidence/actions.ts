'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireEditor } from '@/lib/auth-check'

export async function uploadEvidence(formData: FormData, projectId: string) {
  // 1. SECURITY: Verify user is authenticated AND is an Editor
  let user
  try {
    user = await requireEditor()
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
  // 1. SECURITY: Verify user is authenticated AND is an Editor
  let user
  try {
    user = await requireEditor()
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, message: err.message }
  }

  const supabase = await createClient()

  const file = formData.get('file') as File
  if (!file || !docId) {
    return { success: false, message: "Missing required fields" }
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
