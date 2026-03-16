import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"
import { redirect } from "next/navigation"
import { ActivityListClient } from "./ActivityListClient"
import { ActivityItem } from "@/components/dashboard/ActivityTimeline"
import { GenerateDigestButton } from "./GenerateDigestButton"

export const dynamic = 'force-dynamic'

export default async function ActivityPage() {
    const supabase = await createClient()
    const adminClient = createAdminClient()

    // 1. Auth check (Executive or Editor)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (profile?.role !== 'super_admin' && profile?.role !== 'executive') {
        redirect('/dashboard')
    }

    // 2. Fetch up to 150 total records for a comprehensive active feed
    const [
        { data: auditLogs },
        { data: dailyLogs },
        { data: allProjectNames },
        { data: allProfiles },
    ] = await Promise.all([
        adminClient.from('admin_audit_logs').select('id, action, entity_type, entity_id, changes, created_at, profiles:performed_by(full_name)').order('created_at', { ascending: false }).limit(100),
        adminClient.from('daily_logs').select('id, date, created_at, project_id, created_by').order('created_at', { ascending: false }).limit(100),
        adminClient.from('projects').select('id, name').is('deleted_at', null),
        adminClient.from('profiles').select('id, full_name'),
    ])

    // Build lookups
    const projectNames: Record<string, string> = {}
    const projectList: { id: string, name: string }[] = []
    if (allProjectNames) {
        allProjectNames.forEach(p => {
            projectNames[p.id] = p.name
            projectList.push({ id: p.id, name: p.name })
        })
    }

    const userNames: Record<string, string> = {}
    const userList: { id: string, name: string }[] = []
    if (allProfiles) {
        allProfiles.forEach(p => {
            userNames[p.id] = p.full_name
            userList.push({ id: p.id, name: p.full_name })
        })
    }

    // Map and deduplicate audit logs
    const mappedAuditLogs: ActivityItem[] = (auditLogs || [])
        .filter(log => log.entity_type !== 'daily_log')
        .map(log => {
            let link_url = undefined
            if (log.entity_type === 'project' && log.entity_id) {
                link_url = `/dashboard/projects/${log.entity_id}`
            } else if (log.entity_type === 'payment') {
                link_url = `/dashboard/hr/payments`
            } else if (log.entity_type === 'attendance') {
                link_url = `/dashboard/hr/attendance`
            } else if (log.entity_type === 'leave_request') {
                link_url = `/dashboard/hr/leave`
            }

            // Check if entity_id is a project
            const pName = log.entity_type === 'project' ? projectNames[log.entity_id] : undefined

            return {
                id: log.id,
                action: log.action,
                entity_type: log.entity_type,
                entity_id: log.entity_id,
                link_url,
                project_name: pName,
                user_name: ((log.profiles as unknown) as { full_name: string })?.full_name || 'System',
                created_at: log.created_at
            }
        })

    // Map daily logs
    const mappedDailyLogs: ActivityItem[] = (dailyLogs || []).map(log => {
        const pName = projectNames[log.project_id]
        const uName = userNames[log.created_by]

        return {
            id: `dl_${log.id}`,
            action: 'CREATE',
            entity_type: 'daily_log',
            entity_id: log.id,
            link_url: `/dashboard/projects/${log.project_id}/logs`,
            user_name: uName || 'System',
            project_name: pName || undefined,
            log_date: log.date,
            created_at: log.created_at
        }
    })

    // Merge, sort, and slice the top 150
    const activities: ActivityItem[] = [...mappedAuditLogs, ...mappedDailyLogs]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 150)

    return (
        <div className="space-y-6 pb-8 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 border-none pb-0">Global Activity Log</h1>
                    <p className="text-slate-500 mt-2">Monitor all critical actions across the organization</p>
                </div>
                <div className="flex items-center gap-3">
                    <GenerateDigestButton />
                </div>
            </div>

            <ActivityListClient
                initialActivities={activities}
                projects={projectList}
                users={userList}
            />
        </div>
    )
}
