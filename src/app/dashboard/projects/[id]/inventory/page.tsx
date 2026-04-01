import { createClient } from "@/utils/supabase/server"
import { InventoryTable, type InventoryItem } from "@/components/inventory/InventoryTable"
import { AddStockDialog } from "@/components/inventory/AddStockDialog"
import { MaterialReconciliationCard } from "@/components/inventory/MaterialReconciliationCard"
import { getCategories } from "@/app/dashboard/projects/[id]/inventory/category-actions"
import { Package, AlertTriangle, FileText, IndianRupee } from "lucide-react"

export default async function InventoryPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: inventory } = await supabase
    .from('inventory')
    .select('*')
    .eq('project_id', id)
    .is('deleted_at', null)
    .order('item_name')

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

  const { count: minCount } = await supabase
    .from('material_issue_notes')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', id)

  const categories = await getCategories(id)

  const { data: boqNodes } = await supabase
    .from('contract_boq_nodes')
    .select('id, cesmm3_code, description')
    .eq('project_id', id)
    .eq('is_leaf', true)
    .order('cesmm3_code')

  const { data: reconciliationData } = await supabase
    .from('v_material_reconciliation')
    .select('*')
    .eq('project_id', id)
    .order('consumption_pct', { ascending: false })

  const items = inventory || []
  const lowStockCount = items.filter(i => i.quantity_in_stock <= i.reorder_level).length
  const totalValue = items.reduce((sum: number, i: { quantity_in_stock?: number; last_unit_rate?: number }) => sum + ((i.quantity_in_stock || 0) * (i.last_unit_rate || 0)), 0)

  const formatLKR = (amount: number) => {
    if (!amount) return 'Rs. 0.00'
    return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Items" value={items.length.toString()} icon={<Package className="h-5 w-5 text-blue-600" />} bg="bg-blue-50" />
        <StatCard label="Stock Value" value={formatLKR(totalValue)} icon={<IndianRupee className="h-5 w-5 text-green-600" />} bg="bg-green-50" />
        <StatCard label="MINs Received" value={(minCount || 0).toString()} icon={<FileText className="h-5 w-5 text-indigo-600" />} bg="bg-indigo-50" />
        <StatCard label="Low Stock" value={lowStockCount.toString()} icon={<AlertTriangle className="h-5 w-5 text-red-600" />} bg="bg-red-50" alert={lowStockCount > 0} />
      </div>

      {/* Add Item */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div></div>
        <div className="w-full sm:w-auto [&>button]:w-full">
          <AddStockDialog projectId={id} categories={categories} boqNodes={boqNodes || []} isReadOnly={isReadOnly} />
        </div>
      </div>

      <InventoryTable data={items as unknown as InventoryItem[]} projectId={id} categories={categories} isReadOnly={isReadOnly} />

      {/* Material Reconciliation (BOQ vs Actual) */}
      {reconciliationData && reconciliationData.length > 0 && (
        <MaterialReconciliationCard data={reconciliationData} />
      )}
    </div>
  )
}

function StatCard({ label, value, icon, bg, alert }: {
  label: string; value: string; icon: React.ReactNode; bg: string; alert?: boolean
}) {
  return (
    <div className={`glass-card-solid rounded-xl p-5 ${alert ? 'border-red-300 ring-1 ring-red-100' : ''}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
        <div className={`p-2 rounded-lg ${bg}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900 truncate">{value}</p>
    </div>
  )
}