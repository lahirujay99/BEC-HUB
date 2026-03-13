import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { getIpcDetailsAction } from "@/lib/actions/ipc-billing"
import { IpcDetailView } from "@/components/contract/ipc-detail-view"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function IpcDetailsPage({
    params
}: {
    params: Promise<{ id: string, ipcId: string }>
}) {
    const { id: projectId, ipcId } = await params

    // Fetch combined header & line items
    const response = await getIpcDetailsAction(projectId, ipcId)

    if (!response.success || !response.data?.header) {
        notFound()
    }

    const { header, lineItems } = response.data

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button asChild variant="outline" size="icon" className="h-8 w-8">
                    <Link href={`/dashboard/projects/${projectId}/contract?tab=ipcs`}>
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">
                        Payment Certificate {String(header.ipc_number).padStart(2, '0')}
                    </h2>
                    <p className="text-slate-500 mt-1">Manage line items claims and certifications</p>
                </div>
            </div>

            <IpcDetailView
                header={header}
                lineItems={lineItems}
                projectId={projectId}
                projectFinancials={response.data.projectFinancials}
            />
        </div>
    )
}
