import { createClient } from "@/utils/supabase/server"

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
