import { createClient } from "@/utils/supabase/server"
import { DailyLogsView } from "@/components/logs/DailyLogsView"

export default async function DailyLogsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: inventory } = await supabase
    .from('inventory')
    .select('id, item_name, quantity_in_stock, unit')
    .eq('project_id', id)
    .is('deleted_at', null)

  const { data: project } = await supabase
    .from('projects')
    .select('status, award_date, duration_days')
    .eq('id', id)
    .single()

  const { data: { user } } = await supabase.auth.getUser()
  let isAuditor = false
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    isAuditor = profile?.role === 'auditor'
  }

  const isReadOnly = isAuditor || project?.status === 'completed' || project?.status === 'suspended'

  // FETCH: Logs + Usage + Weather Evidence + Labour + Equipment + Visitors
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
      ),
      daily_labour (
        id,
        category,
        count
      ),
      daily_equipment (
        id,
        equipment_name,
        hours_worked,
        remarks
      ),
      daily_visitors (
        id,
        visitor_name,
        designation,
        purpose,
        remarks
      ),
      daily_dpr_documents (
        id,
        file_url,
        file_name,
        file_type
      )
    `)
    .eq('project_id', id)
    .order('date', { ascending: false })

  return (
    <div className="space-y-6">

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Daily Logs</h2>
          <p className="text-sm text-slate-500">Record site progress, materials, weather impacts, workforce, equipment & visitors.</p>
        </div>
      </div>

      <DailyLogsView
        logs={logs || []}
        projectId={id}
        inventory={inventory || []}
        isReadOnly={isReadOnly}
        awardDate={project?.award_date}
        durationDays={project?.duration_days}
      />
    </div>
  )
}
