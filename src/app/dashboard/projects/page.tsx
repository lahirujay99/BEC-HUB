import { createClient } from "@/utils/supabase/server"
import { ProjectsClientView } from "@/components/projects/ProjectsClientView"

import { getProjectBOQProgressAction } from "@/lib/actions/boq-queries"

export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single()

    // Block laborers from accessing projects page entirely
    if (profile?.role === 'laborer') {
        const { redirect } = await import('next/navigation')
        redirect('/dashboard')
    }

    const { data: userAssignments } = await supabase
        .from('employee_project_assignments')
        .select('project_id')
        .eq('employee_id', user?.id)
        .eq('is_active', true)
        
    const userProjectIds = userAssignments?.map(a => a.project_id) || []

    // Fetch all projects
    let query = supabase
        .from('projects')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })

    if (profile?.role === 'editor' || profile?.role === 'auditor') {
        if (userProjectIds.length > 0) {
            query = query.in('id', userProjectIds)
        } else {
            // Return empty if assigned to none
            query = query.eq('id', '00000000-0000-0000-0000-000000000000')
        }
    }

    const { data: projects, error } = await query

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

    return <ProjectsClientView projects={projectsWithProgress} userRole={profile?.role} />
}
