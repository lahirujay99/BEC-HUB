import { createClient } from "@/utils/supabase/server"
import { PersonalView } from "@/components/dashboard/PersonalView"

export const dynamic = 'force-dynamic'

// IMPORTS FOR ADMIN VIEW
import { NewProjectDialog } from "@/components/projects/NewProjectDialog"
import { StatCard } from "@/components/dashboard/StatCard"
import { ProjectCard } from "@/components/dashboard/ProjectCard"
import { ActivityTimeline, getMockActivities } from "@/components/dashboard/ActivityTimeline"
import { ClipboardList, Construction, Banknote, Clock } from "lucide-react"

const formatLKR = (amount: number) => {
  if (amount >= 1000000) {
    return `Rs. ${(amount / 1000000).toFixed(1)}M`
  }
  return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(amount)
}

export default async function DashboardRoot() {
  const supabase = await createClient()

  // 1. Get Logged In User
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // 2. Check their Role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  // 3. SWITCH VIEW based on Role
  if (profile?.role === 'editor') {
    // Return the Admin Dashboard
    return <AdminDashboard />
  } else if (user) {
    // Return the Laborer/Viewer/Auditor Personal Dashboard
    return <PersonalView userId={user.id} role={profile?.role} />
  }

  return null
}

// ---------------------------------------------
// ENHANCED ADMIN DASHBOARD
// ---------------------------------------------
async function AdminDashboard() {
  const supabase = await createClient()

  // 1. Fetch Projects
  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  // Compute Stats
  const projectCount = projects?.length || 0
  const activeProjects = projects?.filter(p => p.status === 'active' || p.status === 'in_progress').length || 0
  const totalValue = projects?.reduce((acc, p) => acc + (Number(p.contract_value) || 0), 0) || 0
  const pendingTasks = 23 // Placeholder - can be connected to real data later

  // Get mock activities for timeline
  const activities = getMockActivities()

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Operations Center</h2>
          <p className="text-slate-500 mt-1">Overview of all active Waterboard contracts</p>
        </div>
        <NewProjectDialog />
      </div>

      {/* BENTO GRID STATS */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Contracts"
          value={projectCount}
          trend={{ value: "Recorded in database", isPositive: true }}
          icon={ClipboardList}
          color="indigo"
          delay={1}
        />
        <StatCard
          title="Active Projects"
          value={activeProjects}
          trend={{ value: `${projectCount > 0 ? Math.round((activeProjects / projectCount) * 100) : 0}% utilization`, isPositive: true }}
          icon={Construction}
          color="emerald"
          delay={2}
        />
        <StatCard
          title="Total Value"
          value={formatLKR(totalValue)}
          trend={{ value: "All contracts", isPositive: true }}
          icon={Banknote}
          color="amber"
          delay={3}
        />
        <StatCard
          title="Pending Tasks"
          value={pendingTasks}
          trend={{ value: "5 urgent", isPositive: false }}
          icon={Clock}
          color="rose"
          delay={4}
        />
      </div>

      {/* MAIN GRID: Projects + Activity Timeline */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Projects Section - 2/3 width */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900">Recent Contracts</h3>
            <span className="text-sm text-indigo-600 font-medium cursor-pointer hover:underline">
              View All →
            </span>
          </div>

          {projects && projects.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {projects.slice(0, 4).map((project) => (
                <ProjectCard
                  key={project.id}
                  id={project.id}
                  name={project.name}
                  contractNo={project.contract_no}
                  status={project.status}
                  endDateTarget={project.end_date_target}
                  contractValue={project.contract_value}
                  location={project.location}
                  progress={0} // TODO: connect to real progress
                  workersCount={0} // TODO: connect to real workers count
                />
              ))}
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
              <div className="text-4xl mb-3">📋</div>
              <p className="text-lg font-semibold text-slate-900">No projects yet</p>
              <p className="text-sm text-slate-500">Create your first project to get started</p>
            </div>
          )}
        </div>

        {/* Activity Timeline - 1/3 width */}
        <div className="lg:col-span-1">
          <ActivityTimeline activities={activities} />
        </div>
      </div>
    </div>
  )
}