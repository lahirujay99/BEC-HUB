import { createClient } from "@/utils/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { OverviewStatCard } from "@/components/projects/OverviewStatCard"
import { ProjectProgressRing } from "@/components/projects/ProjectProgressRing"
import { QuickActionsPanel } from "@/components/projects/QuickActionsPanel"
import { RecentActivityCard } from "@/components/projects/RecentActivityCard"
import { BudgetSummaryCard } from "@/components/projects/BudgetSummaryCard"
import { InventoryAlertCard } from "@/components/projects/InventoryAlertCard"
import {
  Calendar,
  ClipboardList,
  FileText,
  Package,
  Receipt,
  TrendingUp
} from "lucide-react"
import { differenceInDays, parseISO } from "date-fns"

export default async function ProjectOverviewPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const supabase = await createClient()
  const { id } = await params

  // Fetch all project data in parallel
  const [
    { data: project },
    { data: inventory },
    { data: logs },
    { data: bills },
    { data: docs }
  ] = await Promise.all([
    supabase.from('projects').select('*').eq('id', id).single(),
    supabase.from('inventory').select('*').eq('project_id', id),
    supabase.from('daily_logs').select('*').eq('project_id', id).order('date', { ascending: false }),
    supabase.from('bill_requests').select('*').eq('project_id', id).order('created_at', { ascending: false }),
    supabase.from('project_docs').select('*').eq('project_id', id).order('created_at', { ascending: false })
  ])

  // Calculate timeline stats
  const today = new Date()
  const awardDate = project?.award_date ? parseISO(project.award_date) : today
  const daysElapsed = Math.max(0, differenceInDays(today, awardDate))
  const totalDays = project?.duration_days || 1
  const daysRemaining = Math.max(0, totalDays - daysElapsed)

  // Calculate budget stats
  const contractValue = Number(project?.contract_value) || 0
  const totalPaid = bills?.filter(b => b.status === 'paid' && b.certified_amount)
    .reduce((acc, curr) => acc + Number(curr.certified_amount), 0) || 0
  const pendingBills = bills?.filter(b => b.status === 'submitted')
    .reduce((acc, curr) => acc + Number(curr.total_amount), 0) || 0

  // Calculate inventory stats
  const lowStockCount = inventory?.filter(
    item => Number(item.quantity_in_stock) <= Number(item.reorder_level)
  ).length || 0

  // Calculate log stats
  const logsThisWeek = logs?.filter(log => {
    const logDate = parseISO(log.date)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return logDate >= weekAgo
  }).length || 0

  // Build activity timeline
  const activities = [
    ...(logs?.slice(0, 3).map(log => ({
      id: log.id,
      type: 'log' as const,
      title: `Daily Log - ${new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      description: log.notes,
      date: log.created_at,
    })) || []),
    ...(docs?.slice(0, 2).map(doc => ({
      id: doc.id,
      type: 'evidence' as const,
      title: doc.doc_name || 'Document uploaded',
      description: doc.doc_type,
      date: doc.created_at,
    })) || []),
    ...(bills?.slice(0, 2).map(bill => ({
      id: bill.id,
      type: 'bill' as const,
      title: `Bill ${bill.bill_ref_no}`,
      description: bill.description,
      date: bill.created_at,
      status: bill.status
    })) || [])
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)

  return (
    <div className="space-y-6">

      {/* Stats Grid - Row 1 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <OverviewStatCard
          title="Timeline"
          value={`Day ${daysElapsed}`}
          subtitle={`of ${totalDays} days`}
          icon={Calendar}
          color="indigo"
          trend={{ value: `${daysRemaining} days remaining`, isPositive: daysRemaining > 30 }}
        />
        <OverviewStatCard
          title="Daily Logs"
          value={logs?.length || 0}
          subtitle="Total entries"
          icon={ClipboardList}
          color="emerald"
          trend={{ value: `${logsThisWeek} this week`, isPositive: logsThisWeek > 0 }}
        />
        <OverviewStatCard
          title="Documents"
          value={docs?.length || 0}
          subtitle="Files uploaded"
          icon={FileText}
          color="purple"
        />
        <OverviewStatCard
          title="Inventory Items"
          value={inventory?.length || 0}
          subtitle={lowStockCount > 0 ? `${lowStockCount} low stock` : 'All stocked'}
          icon={Package}
          color={lowStockCount > 0 ? "amber" : "cyan"}
          trend={lowStockCount > 0 ? { value: 'Needs attention', isPositive: false } : undefined}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Left Column - Progress & Budget */}
        <div className="lg:col-span-2 space-y-6">

          {/* Progress Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold text-slate-700 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-indigo-500" />
                Project Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center justify-around gap-6 py-4">
                {/* Timeline Progress */}
                <div className="flex flex-col items-center">
                  <ProjectProgressRing
                    value={daysElapsed}
                    max={totalDays}
                    size={130}
                    strokeWidth={12}
                    label={`${Math.round((daysElapsed / totalDays) * 100)}%`}
                    sublabel="Timeline"
                    color="indigo"
                  />
                  <p className="text-sm text-slate-600 mt-3 font-medium">
                    Day {daysElapsed} of {totalDays}
                  </p>
                </div>

                {/* Budget Progress */}
                <div className="flex flex-col items-center">
                  <ProjectProgressRing
                    value={totalPaid}
                    max={contractValue}
                    size={130}
                    strokeWidth={12}
                    label={`${contractValue > 0 ? Math.round((totalPaid / contractValue) * 100) : 0}%`}
                    sublabel="Budget Used"
                    color="emerald"
                  />
                  <p className="text-sm text-slate-600 mt-3 font-medium">
                    Rs. {(totalPaid / 1000000).toFixed(2)}M received
                  </p>
                </div>

                {/* Documents Progress */}
                <div className="flex flex-col items-center">
                  <ProjectProgressRing
                    value={docs?.length || 0}
                    max={Math.max(docs?.length || 1, 10)}
                    size={130}
                    strokeWidth={12}
                    label={`${docs?.length || 0}`}
                    sublabel="Documents"
                    color="purple"
                  />
                  <p className="text-sm text-slate-600 mt-3 font-medium">
                    Files uploaded
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Budget & Inventory Row */}
          <div className="grid gap-6 md:grid-cols-2">
            <BudgetSummaryCard
              projectId={id}
              contractValue={contractValue}
              totalPaid={totalPaid}
              pendingBills={pendingBills}
              totalBillsCount={bills?.length || 0}
            />
            <InventoryAlertCard
              projectId={id}
              inventory={inventory || []}
            />
          </div>
        </div>

        {/* Right Column - Actions & Activity */}
        <div className="space-y-6">
          <QuickActionsPanel projectId={id} />
          <RecentActivityCard activities={activities} />
        </div>
      </div>
    </div>
  )
}