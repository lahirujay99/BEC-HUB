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