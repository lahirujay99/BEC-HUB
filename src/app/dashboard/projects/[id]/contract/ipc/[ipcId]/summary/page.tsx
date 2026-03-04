import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { getIpcDetailsAction } from "@/lib/actions/ipc-billing"
import { IpcPrintView } from "@/components/contract/ipc-print-view"

export default async function IpcSummaryPage({
    params
}: {
    params: Promise<{ id: string, ipcId: string }>
}) {
    const { id: projectId, ipcId } = await params

    // Fetch project details for the header
    const supabase = await createClient()
    const { data: project } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single()

    // Fetch combined header & line items
    const response = await getIpcDetailsAction(projectId, ipcId)

    if (!response.success || !response.data?.header || !project) {
        notFound()
    }

    const { header, lineItems } = response.data

    return (
        <div className="max-w-4xl mx-auto py-8 print:py-0">
            <IpcPrintView project={project} header={header} lineItems={lineItems} />
        </div>
    )
}
