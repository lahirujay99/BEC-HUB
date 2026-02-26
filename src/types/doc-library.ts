export interface DocLibraryCategory {
    id: string
    name: string
    description: string | null
    icon: string
    color: string
    sort_order: number
    created_at: string
    created_by: string | null
}

export interface DocLibraryDocument {
    id: string
    name: string
    description: string | null
    category_id: string | null
    file_url: string
    file_name: string
    file_type: string
    file_size: number
    file_extension: string
    tags: string[]
    download_count: number
    version: number
    uploaded_by: string | null
    uploaded_at: string
    updated_at: string
    deleted_at: string | null

    // Joined fields
    category?: DocLibraryCategory
    uploader_name?: string
    uploader_avatar?: string
}

export const ALLOWED_FILE_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/png',
    'image/jpeg',
] as const

export const FILE_EXTENSION_MAP: Record<string, string> = {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'image/png': 'png',
    'image/jpeg': 'jpg',
}

export const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25MB
