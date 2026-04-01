import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"
import { PersonalView } from "@/components/dashboard/PersonalView"

export const dynamic = 'force-dynamic'

// IMPORTS FOR ADMIN VIEW
import { NewProjectDialog } from "@/components/projects/NewProjectDialog"
import { StatCard } from "@/components/dashboard/StatCard"
import { ProjectCard } from "@/components/dashboard/ProjectCard"
import { ActivityTimeline, ActivityItem } from "@/components/dashboard/ActivityTimeline"
import { ClipboardList, Construction, Clock, CheckCircle2 } from "lucide-react"
import Link from 'next/link'

import { WelcomeHeader } from "@/components/dashboard/WelcomeHeader"
import { getProjectBOQProgressAction } from "@/lib/actions/boq-queries"

export default async function DashboardRoot() {
  const supabase = await createClient()

  // 1. Get Logged In User
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // 2. Check their Role and Profile details
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single()

  // 3. SWITCH VIEW based on Role
  if (['super_admin', 'executive', 'editor'].includes(profile?.role)) {
    // Return the Admin Dashboard
    return <AdminDashboard profile={profile} user={user} />
  } else if (user) {
    // Return the Laborer/Viewer/Auditor Personal Dashboard
    return <PersonalView userId={user.id} role={profile?.role} />
  }

  return null
}

// ---------------------------------------------
// ENHANCED ADMIN DASHBOARD
// ---------------------------------------------
async function AdminDashboard({ profile, user }: { profile: any, user: any }) {
  const supabase = await createClient()
  const adminClient = createAdminClient()

  // Fetch all necessary data in parallel
  // Note: auditLogs and dailyLogs use adminClient to bypass RLS for global feeds
  const [
    { data: projects },
    { data: auditLogs },
    { data: assignments },
    { count: pendingLeaves },
    { count: draftBills },
    { data: dailyLogs },
    { data: allProjectNames },
    { data: allProfiles },
    { data: userAssignments }
  ] = await Promise.all([
    supabase.from('projects').select('*, project_tasks(progress)').is('deleted_at', null).order('created_at', { ascending: false }),
    adminClient.from('admin_audit_logs').select('id, action, entity_type, entity_id, changes, created_at, profiles:performed_by(full_name)').order('created_at', { ascending: false }).limit(6),
    supabase.from('employee_project_assignments').select('project_id').eq('is_active', true),
    supabase.from('leave_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('ipc_headers').select('*', { count: 'exact', head: true }).eq('status', 'Draft'),
    adminClient.from('daily_logs').select('id, date, created_at, project_id, created_by').order('created_at', { ascending: false }).limit(6),
    adminClient.from('projects').select('id, name').is('deleted_at', null),
    adminClient.from('profiles').select('id, full_name'),
    // Query assigned projects for the current user
    supabase.from('employee_project_assignments').select('project_id').eq('employee_id', user.id).eq('is_active', true)
  ])

  // Get user's active project IDs
  const userProjectIds = userAssignments?.map(a => a.project_id) || []

  // Filter projects by role
  let viewableProjects = projects || []
  if (profile?.role === 'editor' || profile?.role === 'auditor') {
    viewableProjects = viewableProjects.filter(p => userProjectIds.includes(p.id))
  }

  // Extract first name for greeting
  const firstName = profile?.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'User'

  // Calculate top-level stats
  const projectCount = viewableProjects.length
  const activeProjects = viewableProjects.filter(p => p.status === 'active' || p.status === 'in_progress').length
  const completedProjects = viewableProjects.filter(p => p.status === 'completed').length

  // Real pending tasks count
  const pendingTasks = (pendingLeaves || 0) + (draftBills || 0)

  // Map worker counts per project
  const workerCounts: Record<string, number> = {}
  if (assignments) {
    assignments.forEach(a => {
      workerCounts[a.project_id] = (workerCounts[a.project_id] || 0) + 1
    })
  }

  // Build project name lookup
  const projectNames: Record<string, string> = {}
  if (allProjectNames) {
    allProjectNames.forEach(p => {
      projectNames[p.id] = p.name
    })
  }

  // Build user name lookup
  const userNames: Record<string, string> = {}
  if (allProfiles) {
    allProfiles.forEach(p => {
      userNames[p.id] = p.full_name
    })
  }

  // Map audit logs (Excluding daily_logs to prevent duplicates, as they are fetched directly)
  const mappedAuditLogs: ActivityItem[] = (auditLogs || [])
    .filter(log => log.entity_type !== 'daily_log')
    .map(log => {
      // Determine link based on entity type
      let link_url = undefined
      let project_id = undefined
      if (log.entity_type === 'project' && log.entity_id) {
        link_url = `/dashboard/projects/${log.entity_id}`
        project_id = log.entity_id
      } else if (log.entity_type === 'payment') {
        link_url = `/dashboard/hr/payments`
      } else if (log.entity_type === 'attendance') {
        link_url = `/dashboard/hr/attendance`
      } else if (log.entity_type === 'leave_request') {
        link_url = `/dashboard/hr/leave`
      }

      return {
        id: log.id,
        action: log.action,
        entity_type: log.entity_type,
        entity_id: log.entity_id,
        project_id: project_id, // Populate project_id
        link_url,
        user_name: (log.profiles as any)?.full_name || 'System',
        created_at: log.created_at
      }
    })

  // Map daily logs
  const mappedDailyLogs: ActivityItem[] = (dailyLogs || []).map(log => {
    const pName = projectNames[log.project_id]
    const uName = userNames[log.created_by]

    return {
      id: `dl_${log.id}`, // Prefix to avoid ID collisions
      action: 'CREATE',
      entity_type: 'daily_log',
      entity_id: log.id,
      project_id: log.project_id, // Populate project_id
      link_url: `/dashboard/projects/${log.project_id}/logs`,
      user_name: uName || 'System',
      project_name: pName || undefined,
      log_date: log.date,
      created_at: log.created_at
    }
  })

  // Merge, sort, and slice the top 6
  const activities: ActivityItem[] = [...mappedAuditLogs, ...mappedDailyLogs]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6)

  // Fetch BOQ progress for the top 4 projects
  const topProjects = viewableProjects.slice(0, 4)
  const boqProgressPromises = topProjects.map(p => getProjectBOQProgressAction(p.id))
  const boqProgressResults = await Promise.all(boqProgressPromises)

  const progressLookup: Record<string, number> = {}
  topProjects.forEach((p, idx) => {
    progressLookup[p.id] = boqProgressResults[idx].data?.physicalProgress || 0
  })

  return (
    <div className="space-y-8 pb-8">
      {/* SECTION 1: HEADER */}
      <div className="animate-fade-in-up">
        <WelcomeHeader firstName={firstName} role={profile?.role}>
          {profile?.role === 'super_admin' && <NewProjectDialog />}
        </WelcomeHeader>
      </div>

      {/* SECTION 2: STAT CARDS (4 Column Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Contracts"
          value={projectCount}
          trend={{ value: "Recorded in database", isPositive: true }}
          icon={ClipboardList}
          color="primary"
          delay={1}
        />
        <StatCard
          title="Active Projects"
          value={activeProjects}
          trend={{ value: `${projectCount > 0 ? Math.round((activeProjects / projectCount) * 100) : 0}% utilization`, isPositive: true }}
          icon={Construction}
          color="success"
          delay={2}
        />
        <StatCard
          title="Completed Projects"
          value={completedProjects}
          trend={{ value: "On track", isPositive: true }}
          icon={CheckCircle2}
          color="warning"
          delay={3}
        />
        <StatCard
          title="Pending Actions"
          value={pendingTasks}
          trend={{ value: "5 urgent", isPositive: false }}
          icon={Clock}
          color="destructive"
          delay={4}
        />
      </div>

      {/* SECTION 3: MAIN CONTENT (2/3 width Projects, 1/3 width Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Area: Project Cards */}
        <div className="lg:col-span-2 space-y-5 animate-fade-in-up-delay-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900">Recent Contracts</h3>
            <Link href="/dashboard/projects" className="text-sm text-primary font-medium hover:underline">
              View All →
            </Link>
          </div>

          {viewableProjects.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {topProjects.map((project) => {
                // Use BOQ physical progress instead of task average
                const avgProgress = Math.round(progressLookup[project.id] || 0)

                return (
                  <ProjectCard
                    key={project.id}
                    id={project.id}
                    name={project.name}
                    contractNo={project.contract_no}
                    status={project.status}
                    endDateTarget={project.end_date_target}
                    contractValue={project.contract_value}
                    location={project.location}
                    progress={avgProgress}
                    workersCount={workerCounts[project.id] || 0}
                  />
                )
              })}
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
              <div className="text-4xl mb-3">📋</div>
              <p className="text-lg font-semibold text-slate-900">No projects yet</p>
              <p className="text-sm text-slate-500">Create your first project to get started</p>
            </div>
          )}
        </div>

        {/* Right Area: Activity Feed */}
        <div className="animate-fade-in-up-delay-4">
          <ActivityTimeline activities={activities} userProjectIds={userProjectIds} />
        </div>
      </div>
    </div>
  )
}