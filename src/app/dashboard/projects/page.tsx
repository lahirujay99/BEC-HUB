
import { createClient } from "@/utils/supabase/server"
import { ProjectCard } from "@/components/dashboard/ProjectCard"
import { NewProjectDialog } from "@/components/projects/NewProjectDialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Filter, Plus } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
    const supabase = await createClient()

    // Fetch all projects
    const { data: projects, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) {
        console.error("Error fetching projects:", error)
        return <div>Error loading projects</div>
    }

    return (
        <div className="space-y-8">
            {/* HEADER SECTION */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Projects</h1>
                    <p className="text-slate-500 mt-1">Manage all your active engineering contracts and sites.</p>
                </div>
                <NewProjectDialog />
            </div>

            {/* FILTERS & SEARCH */}
            <div className="flex flex-col sm:flex-row gap-4 items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="relative w-full sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search projects by name or contract ID..."
                        className="pl-10 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500"
                    />
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto ml-auto">
                    <Button variant="outline" className="gap-2 text-slate-600">
                        <Filter className="h-4 w-4" />
                        Filter Status
                    </Button>
                    <Button variant="ghost" className="text-slate-500">
                        Sort by: Newest
                    </Button>
                </div>
            </div>

            {/* PROJECTS GRID */}
            {projects && projects.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {projects.map((project) => (
                        <ProjectCard
                            key={project.id}
                            id={project.id}
                            name={project.name}
                            contractNo={project.contract_no}
                            status={project.status}
                            endDateTarget={project.end_date_target}
                            contractValue={project.contract_value}
                            location={project.location}
                            progress={Math.floor(Math.random() * 80) + 10} // Placeholder for progress
                            workersCount={Math.floor(Math.random() * 20) + 5} // Placeholder for workers
                        />
                    ))}
                </div>
            ) : (
                <div className="flex h-96 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 mb-4">
                        <Search className="h-6 w-6 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">No projects found</h3>
                    <p className="text-sm text-slate-500 max-w-sm mt-2 mb-6">
                        Get started by creating a new project contract in the system.
                    </p>
                    <NewProjectDialog />
                </div>
            )}
        </div>
    )
}
