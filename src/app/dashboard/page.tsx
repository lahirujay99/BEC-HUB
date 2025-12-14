import { createClient } from "@/utils/supabase/server"
import { PersonalView } from "@/components/dashboard/PersonalView"

// IMPORTS FOR ADMIN VIEW
import { NewProjectDialog } from "@/components/projects/NewProjectDialog"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowRight, HardHat } from "lucide-react"
import Link from "next/link"

const formatLKR = (amount: number) => {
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
  } else {
    // Return the Laborer/Viewer Personal Dashboard
    return <PersonalView userId={user.id} />
  }
}

// ---------------------------------------------
// EXISTING ADMIN DASHBOARD CODE MOVED HERE
// ---------------------------------------------
async function AdminDashboard() {
  const supabase = await createClient()

  // 1. Fetch Projects
  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false })

  const projectCount = projects?.length || 0

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
           <h2 className="text-3xl font-bold tracking-tight text-slate-900">Operations Center</h2>
           <p className="text-slate-500">Overview of all active Waterboard contracts.</p>
        </div>
        <NewProjectDialog />
      </div>

      {/* STATS */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-white border-l-4 border-l-indigo-500 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Contracts</CardTitle>
            <HardHat className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{projectCount}</div>
            <p className="text-xs text-slate-500">Recorded in database</p>
          </CardContent>
        </Card>
      </div>

      {/* PROJECT GRID */}
      <div>
        <h3 className="mb-4 text-xl font-semibold text-slate-800">Contract List</h3>
        {projects && projects.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <Card key={project.id} className="group flex flex-col hover:border-indigo-300 transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="outline" className="font-mono text-xs uppercase text-slate-500">
                      {project.status}
                    </Badge>
                    <span className="text-xs font-medium text-slate-400">
                       Target: {new Date(project.end_date_target).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base font-bold leading-tight text-slate-900 line-clamp-2">
                    {project.name}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {project.contract_no}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 space-y-4">
                   <div className="rounded bg-slate-50 p-3 text-sm">
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-500">Value:</span>
                        <span className="font-semibold text-slate-900">{formatLKR(project.contract_value)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Location:</span>
                        <span className="font-medium text-slate-800">{project.location || "N/A"}</span>
                      </div>
                   </div>
                </CardContent>
                <CardFooter>
                  <Link href={`/dashboard/projects/${project.id}`} className="w-full">
                     <Button className="w-full justify-between bg-white text-slate-900 border border-slate-200 hover:bg-slate-50 hover:text-indigo-600">
                        View Dashboard 
                        <ArrowRight className="h-4 w-4 opacity-50 group-hover:translate-x-1 group-hover:opacity-100 transition-all" />
                     </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex h-64 flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/50">
            <p className="text-lg font-medium text-slate-900">No projects yet</p>
          </div>
        )}
      </div>
    </div>
  )
}