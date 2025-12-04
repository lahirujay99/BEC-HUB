import { createClient } from "@/utils/supabase/server"
import { UploadEvidenceDialog } from "@/components/evidence/UploadEvidenceDialog"
import { EvidenceTable } from "@/components/evidence/EvidenceTable"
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

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-slate-900">Evidence & Files</h2>
           <p className="text-slate-500">Central digital library for all contract documentation.</p>
        </div>
        <UploadEvidenceDialog projectId={id} />
      </div>

      <Card>
         <CardHeader>
           <CardTitle className="text-lg text-slate-700">Document Registry</CardTitle>
         </CardHeader>
         <CardContent>
            {/* The table handles its own sorting/filtering client-side */}
            <EvidenceTable docs={docs || []} />
         </CardContent>
      </Card>
    </div>
  )
}