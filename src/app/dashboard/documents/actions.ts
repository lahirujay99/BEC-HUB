'use server'

import { createClient } from '@/utils/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import { requireEditor, requireAuth } from '@/lib/auth-check'

export type ActionResponse = {
    success: boolean
    message: string
}

// Helper to make filenames safe
function sanitizeFilename(filename: string) {
    return filename.replace(/[^a-zA-Z0-9.-]/g, '_')
}

// ----------------------------------------------------------------------------
// 1. Upload Template
// ----------------------------------------------------------------------------

export async function uploadTemplate(formData: FormData): Promise<ActionResponse> {
    // 1. SECURITY: Verify user is an editor
    let user
    try {
        user = await requireEditor()
    } catch (error: unknown) {
        const err = error as Error
        return { success: false, message: err.message }
    }

    const supabase = await createClient()

    // 2. Extract Data
    const file = formData.get('file') as File
    const name = formData.get('name') as string
    const description = formData.get('description') as string
    const category_id = formData.get('category_id') as string

    // Extract tags: expected to be a JSON string array if sent via JS, or comma-separated
    let tags: string[] = []
    const tagsData = formData.get('tags') as string
    if (tagsData) {
        try {
            tags = JSON.parse(tagsData)
        } catch {
            tags = tagsData.split(',').map(t => t.trim()).filter(Boolean)
        }
    }

    if (!file || !name) {
        return { success: false, message: 'File and Name are required.' }
    }

    // SECURITY: Validate File Type and Size
    const ALLOWED_MIMES = [
        'application/pdf', 
        'application/msword', 
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'image/jpeg', 
        'image/png'
    ]
    const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

    if (!ALLOWED_MIMES.includes(file.type)) {
        return { success: false, message: 'Invalid file type. Only PDF, Word, Excel, JPG, and PNG are allowed.' }
    }

    if (file.size > MAX_FILE_SIZE) {
        return { success: false, message: 'File size exceeds the 10MB limit.' }
    }

    // 3. Upload File to Storage
    const fileExt = file.name.split('.').pop() || ''
    const cleanFileName = sanitizeFilename(file.name)
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(7)
    const filePath = `${category_id || 'uncategorized'}/${timestamp}_${randomStr}.${fileExt}`

    const { error: uploadError } = await supabase.storage
        .from('doc-library')
        .upload(filePath, file)

    if (uploadError) {
        console.error("Storage Upload Error:", uploadError)
        return { success: false, message: "Failed to upload file to cloud storage." }
    }

    // 4. Get Public URL
    const { data: urlData } = supabase.storage
        .from('doc-library')
        .getPublicUrl(filePath)

    // 5. Insert Database Record
    const { error: dbError } = await supabase
        .from('doc_library')
        .insert({
            name,
            description: description || null,
            category_id: category_id || null,
            file_url: urlData.publicUrl,
            file_name: cleanFileName,
            file_type: file.type,
            file_size: file.size,
            file_extension: fileExt,
            tags,
            uploaded_by: user.id
        })

    if (dbError) {
        console.error("DB Insert Error:", dbError)
        return { success: false, message: "File uploaded but database record failed." }
    }

    revalidatePath('/dashboard/documents')
    return { success: true, message: "Template uploaded successfully." }
}

// ----------------------------------------------------------------------------
// 2. Update Template Metadata
// ----------------------------------------------------------------------------

export async function updateTemplate(formData: FormData): Promise<ActionResponse> {
    // 1. SECURITY
    try {
        await requireEditor()
    } catch (error: unknown) {
        const err = error as Error
        return { success: false, message: err.message }
    }

    const id = formData.get('id') as string
    const name = formData.get('name') as string
    const description = formData.get('description') as string
    const category_id = formData.get('category_id') as string

    if (!id || !name) {
        return { success: false, message: 'Document ID and Name are required.' }
    }

    let tags: string[] = []
    const tagsData = formData.get('tags') as string
    if (tagsData) {
        try {
            tags = JSON.parse(tagsData)
        } catch {
            tags = tagsData.split(',').map(t => t.trim()).filter(Boolean)
        }
    }

    const supabase = await createClient()

    // Use Admin client for updates to bypass RLS issues if any
    const supabaseAdmin = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { error } = await supabaseAdmin
        .from('doc_library')
        .update({
            name,
            description: description || null,
            category_id: category_id || null,
            tags,
            updated_at: new Date().toISOString()
        })
        .eq('id', id)

    if (error) {
        console.error("Update Template Error:", error)
        return { success: false, message: "Failed to update template details." }
    }

    revalidatePath('/dashboard/documents')
    return { success: true, message: "Template updated successfully." }
}

// ----------------------------------------------------------------------------
// 3. Delete Template (Soft Delete)
// ----------------------------------------------------------------------------

export async function deleteTemplate(formData: FormData): Promise<ActionResponse> {
    // 1. SECURITY
    try {
        await requireEditor()
    } catch (error: unknown) {
        const err = error as Error
        return { success: false, message: err.message }
    }

    const id = formData.get('id') as string
    if (!id) return { success: false, message: 'Document ID is required.' }

    const supabaseAdmin = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { error } = await supabaseAdmin
        .from('doc_library')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id)

    if (error) {
        console.error("Delete Template Error:", error)
        return { success: false, message: "Failed to delete template." }
    }

    revalidatePath('/dashboard/documents')
    return { success: true, message: "Template deleted successfully." }
}

// ----------------------------------------------------------------------------
// 4. Increment Download Count
// ----------------------------------------------------------------------------

export async function incrementDownloadCount(id: string): Promise<ActionResponse> {
    // 1. SECURITY - anyone logged in can download
    try {
        await requireAuth()
    } catch (error: unknown) {
        const err = error as Error
        return { success: false, message: err.message }
    }

    if (!id) return { success: false, message: 'Document ID is required.' }

    const supabaseAdmin = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Use atomic RPC to prevent race conditions under high load
    const { error } = await supabaseAdmin.rpc('increment_doc_download', { doc_id: id });

    if (error) {
        console.error("Increment Download Error:", error)
        return { success: false, message: "Failed to update download stats." }
    }

    revalidatePath('/dashboard/documents')
    return { success: true, message: "Download count updated." }
}

// ----------------------------------------------------------------------------
// 5. Category Management
// ----------------------------------------------------------------------------

export async function createCategory(formData: FormData): Promise<ActionResponse> {
    try {
        const user = await requireEditor()
        const name = formData.get('name') as string
        const description = formData.get('description') as string || null
        const color = formData.get('color') as string || 'slate'
        const icon = formData.get('icon') as string || 'folder'

        if (!name) return { success: false, message: "Category name is required." }

        const supabaseAdmin = createSupabaseClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        )

        const { error } = await supabaseAdmin
            .from('doc_library_categories')
            .insert({
                name,
                description,
                color,
                icon,
                created_by: user.id
            })

        if (error) {
            if (error.code === '23505') return { success: false, message: "Category name already exists." }
            return { success: false, message: "Failed to create category." }
        }

        revalidatePath('/dashboard/documents')
        return { success: true, message: "Category created." }
    } catch (error: unknown) {
        const err = error as Error
        return { success: false, message: err.message }
    }
}

export async function deleteCategory(id: string): Promise<ActionResponse> {
    try {
        await requireEditor()
        if (!id) return { success: false, message: "Category ID is required." }

        const supabaseAdmin = createSupabaseClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        )

        // Check if category is in use
        const { count, error: countError } = await supabaseAdmin
            .from('doc_library')
            .select('id', { count: 'exact', head: true })
            .eq('category_id', id)
            .is('deleted_at', null)

        if (countError) return { success: false, message: "Failed to verify category usage." }
        if (count && count > 0) return { success: false, message: "Cannot delete category: it is being used by active documents." }

        const { error } = await supabaseAdmin
            .from('doc_library_categories')
            .delete()
            .eq('id', id)

        if (error) return { success: false, message: "Failed to delete category." }

        revalidatePath('/dashboard/documents')
        return { success: true, message: "Category deleted." }
    } catch (error: unknown) {
        const err = error as Error
        return { success: false, message: err.message }
    }
}
