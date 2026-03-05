import { createClient } from "@/utils/supabase/server"
import { UploadEvidenceDialog } from "@/components/evidence/UploadEvidenceDialog"
import { EvidenceView } from "@/components/evidence/EvidenceView"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

export default async function EvidencePage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch docs securely for this project
  const { data: docs } = await supabase
    .from('project_docs')
    .select('*')
    .eq('project_id', id)
    .order('doc_date', { ascending: false })

  const { data: project } = await supabase
    .from('projects')
    .select('status')
    .eq('id', id)
    .single()

  const { data: { user } } = await supabase.auth.getUser()
  let isAuditor = false
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    isAuditor = profile?.role === 'auditor'
  }

  const isReadOnly = isAuditor || project?.status === 'completed' || project?.status === 'suspended'

  return (
    <div className="space-y-6">

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Evidence & Files</h2>
          <p className="text-sm text-slate-500">Central digital library for all contract documentation.</p>
        </div>
        <div className="w-full sm:w-auto [&>button]:w-full">
          <UploadEvidenceDialog projectId={id} isReadOnly={isReadOnly} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-slate-700">Document Registry</CardTitle>
        </CardHeader>
        <CardContent>
          {/* The table handles its own sorting/filtering client-side */}
          <EvidenceView docs={docs || []} isReadOnly={isReadOnly} />
        </CardContent>
      </Card>
    </div>
  )
}