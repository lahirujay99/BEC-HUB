import { createClient } from "@/utils/supabase/server"
import { MinHistoryTable } from "@/components/inventory/MinHistoryTable"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { getMinList } from "@/app/dashboard/projects/[id]/inventory/actions"

export default async function MinHistoryPage({
    params
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const data = await getMinList(id)

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href={`/dashboard/projects/${id}/inventory`}>
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">MIN History</h2>
                        <p className="text-slate-500">All Material Issue Notes received for this project.</p>
                    </div>
                </div>
                <Button asChild>
                    <Link href={`/dashboard/projects/${id}/inventory/receive`}>
                        + New MIN
                    </Link>
                </Button>
            </div>

            <MinHistoryTable data={data as any} projectId={id} />
        </div>
    )
}
