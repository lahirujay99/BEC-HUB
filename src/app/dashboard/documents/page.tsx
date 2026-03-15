import { createClient } from "@/utils/supabase/server"
import { DocumentLibraryView } from "@/components/documents/DocumentLibraryView"
import { DocLibraryDocument, DocLibraryCategory } from "@/types/doc-library"

export const dynamic = 'force-dynamic'

export default async function DocumentLibraryPage() {
    const supabase = await createClient()

    // 1. Get Logged In User & Role
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    const isEditor = profile?.role === 'editor' || profile?.role === 'super_admin'

    // 2. Fetch Categories
    const { data: categoriesData } = await supabase
        .from('doc_library_categories')
        .select('*')
        .order('sort_order', { ascending: true })

    const categories = (categoriesData || []) as DocLibraryCategory[]

    // 3. Fetch Documents (not deleted)
    const { data: documentsData } = await supabase
        .from('doc_library')
        .select(`
      *,
      category:doc_library_categories(*)
    `)
        .is('deleted_at', null)
        .order('uploaded_at', { ascending: false })

    // Map the joined data to match our TypeScript interface
    const documents = (documentsData || []).map(doc => ({
        ...doc,
        category: doc.category || undefined,
        // Uploader profile disabled until exact FK matching is confirmed
        // uploader_name: doc.uploader?.full_name || undefined,
        // uploader_avatar: doc.uploader?.avatar_url || undefined,
    })) as DocLibraryDocument[]

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Document Library</h2>
                    <p className="text-sm text-slate-500">Central repository for company templates, forms, and standard documents.</p>
                </div>
            </div>

            {/* MAIN VIEW COMPONENT */}
            <DocumentLibraryView
                initialDocuments={documents}
                categories={categories}
                isEditor={isEditor}
            />
        </div>
    )
}
