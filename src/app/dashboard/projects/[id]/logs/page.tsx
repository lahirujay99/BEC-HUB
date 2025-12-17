import { createClient } from "@/utils/supabase/server"
import { NewLogDialog } from "@/components/logs/NewLogDialog"
import { DailyLogsView } from "@/components/logs/DailyLogsView"

export default async function DailyLogsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: inventory } = await supabase
    .from('inventory')
    .select('id, item_name, quantity_in_stock, unit')
    .eq('project_id', id)

  // FETCH: Logs + Usage + Weather Evidence
  const { data: logs } = await supabase
    .from('daily_logs')
    .select(`
      *,
      daily_material_usage (
        id,
        quantity_used,
        inventory ( item_name, unit )
      ),
      weather_evidence (
        id,
        image_url,
        notes
      )
    `)
    .eq('project_id', id)
    .order('date', { ascending: false })

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Daily Logs</h2>
          <p className="text-slate-500">Record site progress, materials, and weather impacts.</p>
        </div>
      </div>

      <DailyLogsView
        logs={logs || []}
        projectId={id}
        inventory={inventory || []}
      />
    </div>
  )
}
