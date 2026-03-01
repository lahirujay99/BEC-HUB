import { createClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"

/**
 * Authorization Helper - Ensures user is logged in AND has Editor role
 * Use this in all server actions that modify critical data
 * 
 * @throws Error if not authenticated or not an editor
 * @returns The authenticated user object
 */
export async function requireEditor() {
    const supabase = await createClient()

    // 1. Check Authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        throw new Error("Unauthorized: Login required")
    }

    // 2. Verify Editor Role from Database (not session metadata which can be stale)
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (profile?.role !== 'editor') {
        throw new Error("Forbidden: Editor access required")
    }

    return user // Return user if all checks pass
}

/**
 * Lighter check - Just ensures user is authenticated
 * Use for user-specific actions like profile updates
 * 
 * @throws Error if not authenticated
 * @returns The authenticated user object
 */
export async function requireAuth() {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        throw new Error("Unauthorized: Login required")
    }

    return user
}

/**
 * Project Scoped Security - The Silo
 * Ensures the user has access to a specific project. Editors and Executives get universal access; Auditors need explicit permission.
 * 
 * @throws Error if not authenticated or not authorized for the project
 * @returns The authenticated user object
 */
export async function requireProjectAccess(projectId: string) {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error("Unauthorized: Login required")

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()

    // Editors and Executives automatically get access to all projects
    if (profile?.role === 'editor' || profile?.role === 'executive') return user;

    // Auditors must be on the Guest List for this specific project ID
    if (profile?.role === 'auditor') {
        // Use the Admin client here to bypass RLS, because the employee_project_assignments
        // table might be missing a SELECT policy that explicitly allows auditors to read their own rows.
        const adminClient = createAdminClient()
        const { data: permission } = await adminClient
            .from('employee_project_assignments')
            .select('id')
            .eq('employee_id', user.id)
            .eq('project_id', projectId)
            .eq('is_active', true)
            .single()

        if (!permission) {
            throw new Error("Access Denied: You do not have auditor privileges for this project.")
        }
        return user;
    }

    throw new Error("Forbidden")
}
