import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { ProjectSettingsForm } from "@/components/projects/settings/ProjectSettingsForm"
import { TeamManagement } from "@/components/projects/settings/TeamManagement"
import { NotificationPreferences } from "@/components/projects/settings/NotificationPreferences"
import { StatusControls } from "@/components/projects/settings/StatusControls"
import { DangerZone } from "@/components/projects/settings/DangerZone"

export default async function ProjectSettingsPage({
    params
}: {
    params: Promise<{ id: string }>
}) {
    const supabase = await createClient()
    const { id } = await params

    const { data: project } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single()

    if (!project) {
        notFound()
    }

    const { data: { user } } = await supabase.auth.getUser()
    let role = 'laborer'
    if (user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (profile) role = profile.role
    }

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-12">
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">Project Settings</h2>
                <p className="text-sm text-slate-500 mt-1">
                    Manage project details, team access, and dangerous operations here.
                </p>
            </div>

            <div className="grid gap-6">
                <ProjectSettingsForm project={project} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <TeamManagement />
                    <NotificationPreferences />
                </div>

                <StatusControls project={project} />
                {role === 'super_admin' && (
                    <DangerZone project={project} />
                )}
            </div>
        </div>
    )
}
