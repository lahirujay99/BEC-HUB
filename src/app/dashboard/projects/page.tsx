import { createClient } from "@/utils/supabase/server"
import { ProjectsClientView } from "@/components/projects/ProjectsClientView"

import { getProjectBOQProgressAction } from "@/lib/actions/boq-queries"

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

    // Fetch progress for all projects concurrently
    const projectsWithProgress = await Promise.all(
        projects.map(async (project) => {
            const progressRes = await getProjectBOQProgressAction(project.id)
            return {
                ...project,
                progress: progressRes.data?.physicalProgress || 0
            }
        })
    )

    return <ProjectsClientView projects={projectsWithProgress} />
}
