import { createClient } from "@/utils/supabase/server"
import { ProgrammeView } from "@/components/programme/ProgrammeView"

export default async function ProgrammePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const supabase = await createClient()

    const { data: tasks } = await supabase
        .from('project_tasks')
        .select('*')
        .eq('project_id', id)
        .order('sort_order', { ascending: true })

    // Get project dates for timeline context
    const { data: project } = await supabase
        .from('projects')
        .select('award_date, duration_days, end_date_target, revised_completion_date, status')
        .eq('id', id)
        .single()

    const { data: { user } } = await supabase.auth.getUser()
    let isAuditor = false
    if (user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        isAuditor = profile?.role === 'auditor'
    }

    const isReadOnly = isAuditor || project?.status === 'completed' || project?.status === 'suspended'

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">Programme</h2>
                    <p className="text-slate-500">Manage project schedule and track activity progress.</p>
                </div>
            </div>

            <ProgrammeView
                tasks={tasks || []}
                projectId={id}
                projectStartDate={project?.award_date || null}
                projectEndDate={project?.revised_completion_date || project?.end_date_target || null}
                isReadOnly={isReadOnly}
            />
        </div>
    )
}
