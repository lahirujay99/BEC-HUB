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

    if (profile?.role !== 'editor' && profile?.role !== 'super_admin') {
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

    // Super Admin and Executive automatically get access to all projects
    if (profile?.role === 'super_admin' || profile?.role === 'executive') return user;

    // Editors and Auditors must be explicitly assigned to this specific project ID
    if (profile?.role === 'editor' || profile?.role === 'auditor') {
        // Use the Admin client here to bypass RLS, because the employee_project_assignments
        // table might be missing a SELECT policy that explicitly allows reading own rows.
        const adminClient = createAdminClient()
        const { data: permission } = await adminClient
            .from('employee_project_assignments')
            .select('id')
            .eq('employee_id', user.id)
            .eq('project_id', projectId)
            .eq('is_active', true)
            .single()

        if (!permission) {
            throw new Error("Access Denied: You do not have access to this project.")
        }
        return user;
    }

    throw new Error("Forbidden")
}

/**
 * Ensures user is Super Admin
 * Use this for system-wide configuration and user management
 * 
 * @throws Error if not authenticated or not a super admin
 * @returns The authenticated user object
 */
export async function requireSuperAdmin() {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error("Unauthorized: Login required")

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (profile?.role !== 'super_admin') throw new Error("Forbidden: Super Admin access required")
    
    return user
}

/**
 * Ensures user has Write Access to a project (Super Admin OR assigned Editor)
 * Executives (CEO) are read-only and will be denied by this.
 * 
 * @throws Error if not authenticated or missing write access
 * @returns The authenticated user object
 */
export async function requireWriteAccess(projectId: string) {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error("Unauthorized: Login required")

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()

    if (profile?.role === 'super_admin') return user;

    if (profile?.role === 'editor') {
        const adminClient = createAdminClient()
        const { data: permission } = await adminClient
            .from('employee_project_assignments')
            .select('id')
            .eq('employee_id', user.id)
            .eq('project_id', projectId)
            .eq('is_active', true)
            .single()

        if (!permission) throw new Error("Access Denied: You are not assigned to this project.")
        return user;
    }

    throw new Error("Forbidden: Write access required")
}

/**
 * Ensures user can Approve variations/EOT/IPC (Super Admin OR Executive)
 * 
 * @throws Error if not authenticated or not an approver
 * @returns The authenticated user object
 */
export async function requireApprover() {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error("Unauthorized: Login required")

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (profile?.role !== 'super_admin' && profile?.role !== 'executive') {
        throw new Error("Forbidden: Approval access required")
    }
    
    return user
}
