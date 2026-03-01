import { createClient } from "@/utils/supabase/server"
import { ProjectsClientView } from "@/components/projects/ProjectsClientView"

export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
    const supabase = await createClient()

    // Fetch all projects
    const { data: projects, error } = await supabase
        .from('projects')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })

    if (error) {
        console.error("Error fetching projects:", error)
        return <div>Error loading projects</div>
    }

    return <ProjectsClientView projects={projects} />
}
