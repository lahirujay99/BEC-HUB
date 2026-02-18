import { createClient } from "@/utils/supabase/server"
import { AddStockDialog } from "@/components/inventory/AddStockDialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { InventoryTable } from "@/components/inventory/InventoryTable"

export default async function InventoryPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch Inventory sorted by name
  const { data: inventory } = await supabase
    .from('inventory')
    .select('*')
    .eq('project_id', id)
    .order('item_name')

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Project Inventory</h2>
          <p className="text-slate-500">Live track of on-site materials.</p>
        </div>
        <AddStockDialog projectId={id} />
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
          <CardTitle className="text-base font-semibold text-slate-800">Current Stock Levels</CardTitle>
        </CardHeader>
        <CardContent className="p-0 sm:p-4">
          {/* Client Component handles Search, Filters, and Actions */}
          <InventoryTable data={inventory || []} projectId={id} />
        </CardContent>
      </Card>
    </div>
  )
}