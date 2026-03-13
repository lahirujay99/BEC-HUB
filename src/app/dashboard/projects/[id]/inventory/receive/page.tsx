import { createClient } from "@/utils/supabase/server"
import { BulkGRNForm } from "@/components/inventory/BulkGRNForm"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function BulkReceivePage({
    params
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const supabase = await createClient()

    // Fetch Inventory for the dropdown
    const { data: inventory } = await supabase
        .from('inventory')
        .select('id, item_name, item_code, unit')
        .eq('project_id', id)
        .is('deleted_at', null)
        .order('item_name')

    return (
        <div className="space-y-6 pb-20">

            {/* Page Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href={`/dashboard/projects/${id}/inventory`}>
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">New Goods Received Note (GRN)</h2>
                    <p className="text-slate-500">Record a new material issue note from the Waterboard.</p>
                </div>
            </div>

            <BulkGRNForm projectId={id} inventoryItems={inventory || []} />
        </div>
    )
}
