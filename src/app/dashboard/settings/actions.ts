'use server'

import { createClient } from "@supabase/supabase-js"
import { createClient as createServerClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { createSystemUser } from '@/lib/actions/user-management'

// Initialize Supabase Admin Client using the Service Role Key
// This bypasses RLS, so it MUST ONLY be used in secure server actions
// after strictly verifying the user's admin role.
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

/**
 * Helper to ensure the caller is an Editor
 */
async function verifyEditor() {
    const supabase = await createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (profile?.role !== 'editor') {
        throw new Error("Unauthorized - Editor role required")
    }
}

/**
 * Server Action: Update User Profile & Role
 */
export async function updateUserProfile(
    userId: string,
    fullName: string,
    role: string,
    projectIds?: string[],
    additionalData?: {
        phone?: string | null;
        nic_number?: string | null;
        address?: string | null;
        department_id?: string | null;
        designation_id?: string | null;
        employment_type?: string | null;
        date_of_birth?: string | null;
    }
) {
    try {
        // 1. Authenticate the Editor
        await verifyEditor()

        const updatePayload: any = {
            full_name: fullName,
            role: role
        }

        if (additionalData) {
            if (additionalData.phone !== undefined) updatePayload.phone = additionalData.phone;
            if (additionalData.nic_number !== undefined) updatePayload.nic_number = additionalData.nic_number;
            if (additionalData.address !== undefined) updatePayload.address = additionalData.address;
            if (additionalData.department_id !== undefined) updatePayload.department_id = additionalData.department_id;
            if (additionalData.designation_id !== undefined) updatePayload.designation_id = additionalData.designation_id;
            if (additionalData.employment_type !== undefined) updatePayload.employment_type = additionalData.employment_type;
            if (additionalData.date_of_birth !== undefined) updatePayload.date_of_birth = additionalData.date_of_birth;
        }

        // 2. Update the public profiles table
        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update(updatePayload)
            .eq('id', userId)

        if (profileError) throw profileError

        // 3. Handle Project Permissions if they are an Auditor
        if (role === 'auditor') {
            // First, wipe their existing permissions
            await supabaseAdmin
                .from('employee_project_assignments')
                .delete()
                .eq('employee_id', userId)

            // Then, insert the new ones if provided
            if (projectIds && projectIds.length > 0) {
                // Fetch current user id FIRST before mapping
                const grantingUserId = (await createServerClient()).auth.getUser().then(res => res.data.user?.id)
                const granterId = await grantingUserId

                const permissions = projectIds.map(projectId => ({
                    project_id: projectId,
                    employee_id: userId,
                    role_on_project: 'auditor', // They are an auditor
                    assigned_by: granterId,
                    is_active: true
                }))

                const { error: permError } = await supabaseAdmin
                    .from('employee_project_assignments')
                    .insert(permissions)

                if (permError) throw permError
            }
        } else {
            // If they are no longer an auditor, ensure permissions are wiped
            await supabaseAdmin
                .from('employee_project_assignments')
                .delete()
                .eq('employee_id', userId)
        }

        // Refresh the settings page
        revalidatePath('/dashboard/settings')
        return { success: true }
    } catch (error: unknown) {
        const err = error as Error
        console.error("Failed to update user:", err)
        return { success: false, error: err.message }
    }
}

/**
 * Server Action: Fully Delete User System-Wide
 */
export async function deleteSystemUser(userId: string) {
    try {
        // 1. Authenticate the Editor
        await verifyEditor()

        // 1.5 Prevent self-deletion
        const currentUser = (await createServerClient()).auth.getUser()
        const currentUserId = (await currentUser).data.user?.id
        if (userId === currentUserId) {
            throw new Error("You cannot permanently delete your own account.")
        }

        // 2. Clear out manual dependencies that lack ON DELETE CASCADE in the Postgres schema.
        // The most common blockers for Auditor/recent accounts are assignments and logs.
        await supabaseAdmin.from('employee_project_assignments').delete().eq('employee_id', userId)
        await supabaseAdmin.from('employee_project_assignments').delete().eq('assigned_by', userId)
        await supabaseAdmin.from('admin_audit_logs').delete().eq('performed_by', userId)
        await supabaseAdmin.from('notifications').delete().eq('profile_id', userId)

        // Ensure to nullify references where the user created something (to keep the record)
        await supabaseAdmin.from('daily_logs').update({ created_by: null }).eq('created_by', userId)
        await supabaseAdmin.from('material_issue_notes').update({ created_by: null }).eq('created_by', userId)

        // 3. Delete the user from Supabase Auth
        // This will automatically wipe their basic `profiles` record via the auth trigger,
        // but it will fail if any RESTRICT foreign keys are still pointing to their UUID.
        const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId)

        if (authError) throw authError

        // Refresh the settings page
        revalidatePath('/dashboard/settings')
        return { success: true }
    } catch (error: unknown) {
        const err = error as Error
        console.error("Failed to delete user:", err)
        return { success: false, error: err.message }
    }
}


/**
 * Server Action: Create New User
 */
export async function createUser(data: { email: string, password?: string, fullName: string, role: string, projectIds?: string[] }) {
    const result = await createSystemUser(data);

    if (result.success) {
        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true }
    } else {
        return { success: false, error: result.error || "Failed to create user." }
    }
}

/**
 * Server Action: Reset User Password
 */
export async function resetUserPassword(userId: string, newPassword: string) {
    try {
        await verifyEditor()
        const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
            password: newPassword
        })
        if (error) throw error
        return { success: true }
    } catch (error: unknown) {
        const err = error as Error
        console.error("Failed to reset password:", err)
        return { success: false, error: err.message }
    }
}

/**
 * Server Action: Toggle User Deactivation Status
 */
export async function toggleUserStatus(userId: string, isActive: boolean) {
    try {
        await verifyEditor()

        // Prevent self-deactivation
        const currentUser = (await createServerClient()).auth.getUser()
        const currentUserId = (await currentUser).data.user?.id
        if (userId === currentUserId) {
            throw new Error("You cannot deactivate your own account.")
        }

        // Requires `is_active` column in DB (Milestone 2)
        const { error } = await supabaseAdmin
            .from('profiles')
            .update({ is_active: isActive })
            .eq('id', userId)

        if (error) throw error

        revalidatePath('/dashboard/settings')
        return { success: true }
    } catch (error: unknown) {
        const err = error as Error
        console.error("Failed to toggle status:", err)
        return { success: false, error: err.message }
    }
}
