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

import { WelcomeHeader } from "@/components/dashboard/WelcomeHeader"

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
  if (profile?.role === 'editor') {
    // Return the Admin Dashboard
    return <AdminDashboard profile={profile} />
  } else if (user) {
    // Return the Laborer/Viewer/Auditor Personal Dashboard
    return <PersonalView userId={user.id} role={profile?.role} />
  }

  return null
}

// ---------------------------------------------
// ENHANCED ADMIN DASHBOARD
// ---------------------------------------------
async function AdminDashboard({ profile }: { profile: any }) {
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

  // Get first name from profile
  const firstName = profile?.full_name?.split(' ')[0] || 'User'

  return (
    <div className="space-y-8 pb-8">
      {/* HEADER SECTION */}
      <WelcomeHeader firstName={firstName} role={profile?.role}>
        <NewProjectDialog />
      </WelcomeHeader>

      {/* BENTO GRID MAIN LAYOUT */}
      <div className="bento-grid bento-dashboard">
        {/* ROW 1: STAT CARDS */}
        <div className="bento-col-span-1">
          <StatCard
            title="Total Contracts"
            value={projectCount}
            trend={{ value: "Recorded in database", isPositive: true }}
            icon={ClipboardList}
            color="indigo"
            delay={1}
          />
        </div>

        <div className="bento-col-span-1">
          <StatCard
            title="Active Projects"
            value={activeProjects}
            trend={{ value: `${projectCount > 0 ? Math.round((activeProjects / projectCount) * 100) : 0}% utilization`, isPositive: true }}
            icon={Construction}
            color="emerald"
            delay={2}
          />
        </div>

        <div className="bento-col-span-2">
          <StatCard
            title="Total Value"
            value={formatLKR(totalValue)}
            trend={{ value: "All contracts combined", isPositive: true }}
            icon={Banknote}
            color="amber"
            delay={3}
          />
        </div>

        {/* ROW 2: PROJECTS & ACTIVITY */}
        <div className="bento-col-span-3 space-y-5">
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

        {/* SIDE COLUMN: PENDING TASKS + ACTIVITY */}
        <div className="bento-col-span-1 space-y-6">
          <StatCard
            title="Pending Tasks"
            value={pendingTasks}
            trend={{ value: "5 urgent", isPositive: false }}
            icon={Clock}
            color="rose"
            delay={4}
          />
          <ActivityTimeline activities={activities} />
        </div>
      </div>
    </div>
  )
}