'use server'

import { createClient } from "@supabase/supabase-js"
import { createClient as createServerClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { createSystemUser } from '@/lib/actions/user-management'
import { createLogger } from '@/lib/logger'
import { requireSuperAdmin } from '@/lib/auth-check'

const logger = createLogger('settings-actions')

// Initialize Supabase Admin Client using the Service Role Key
// This bypasses RLS, so it MUST ONLY be used in secure server actions
// after strictly verifying the user's admin role.
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)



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
    }
) {
    try {
        // 1. Authenticate as Super Admin
        await requireSuperAdmin()

        // Validate role input
        const allowedRoles = ['super_admin', 'editor', 'auditor', 'executive', 'laborer']
        if (!allowedRoles.includes(role)) {
            return { success: false, error: "Invalid role specified." }
        }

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
        logger.error({ err, userId }, "Failed to update user")
        return { success: false, error: err.message }
    }
}

/**
 * Server Action: Fully Delete User System-Wide
 */
export async function deleteSystemUser(userId: string) {
    try {
        // 1. Authenticate as Super Admin
        await requireSuperAdmin()

        // 1.5 Prevent self-deletion
        const currentUser = (await createServerClient()).auth.getUser()
        const currentUserId = (await currentUser).data.user?.id
        if (userId === currentUserId) {
            throw new Error("You cannot permanently delete your own account.")
        }

        // 2. Clear out dependencies that lack ON DELETE CASCADE in Postgres

        // NULLIFICATIONS (Preserve the record, but detach the user as the actor)
        await supabaseAdmin.from('daily_logs').update({ created_by: null }).eq('created_by', userId)
        await supabaseAdmin.from('material_issue_notes').update({ created_by: null }).eq('created_by', userId)
        await supabaseAdmin.from('doc_library').update({ uploaded_by: null }).eq('uploaded_by', userId)
        await supabaseAdmin.from('doc_library_categories').update({ created_by: null }).eq('created_by', userId)
        await supabaseAdmin.from('project_docs').update({ uploaded_by: null }).eq('uploaded_by', userId)
        await supabaseAdmin.from('project_docs').update({ certified_by: null }).eq('certified_by', userId)
        await supabaseAdmin.from('ipc_headers').update({ certified_by: null }).eq('certified_by', userId)
        await supabaseAdmin.from('leave_requests').update({ approved_by: null }).eq('approved_by', userId)
        await supabaseAdmin.from('payment_records').update({ recorded_by: null }).eq('recorded_by', userId)
        await supabaseAdmin.from('attendance_records').update({ recorded_by: null }).eq('recorded_by', userId)
        await supabaseAdmin.from('project_permissions').update({ granted_by: null }).eq('granted_by', userId)
        await supabaseAdmin.from('inventory_transactions').update({ performed_by: null }).eq('performed_by', userId)
        await supabaseAdmin.from('variation_ledger').update({ created_by: null }).eq('created_by', userId)
        await supabaseAdmin.from('variation_ledger').update({ approved_by: null }).eq('approved_by', userId)
        await supabaseAdmin.from('time_extensions').update({ requested_by: null }).eq('requested_by', userId)
        await supabaseAdmin.from('time_extensions').update({ reviewed_by: null }).eq('reviewed_by', userId)
        await supabaseAdmin.from('employee_project_assignments').update({ assigned_by: null }).eq('assigned_by', userId)

        // DELETIONS (Destroy records where the user is the primary subject or a mandatory actor)
        // These relations correspond to NOT NULL foreign keys to the users/profiles table
        await supabaseAdmin.from('employee_project_assignments').delete().eq('employee_id', userId)
        await supabaseAdmin.from('admin_audit_logs').delete().eq('performed_by', userId)
        await supabaseAdmin.from('notifications').delete().eq('profile_id', userId)
        await supabaseAdmin.from('attendance_records').delete().eq('employee_id', userId)
        await supabaseAdmin.from('leave_requests').delete().eq('employee_id', userId)
        await supabaseAdmin.from('payment_records').delete().eq('employee_id', userId)
        await supabaseAdmin.from('salary_advances').delete().eq('user_id', userId)
        await supabaseAdmin.from('salary_advances').delete().eq('approved_by', userId)
        await supabaseAdmin.from('project_permissions').delete().eq('user_id', userId)
        await supabaseAdmin.from('daily_dpr_documents').delete().eq('uploaded_by', userId)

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
        logger.error({ err, userId }, "Failed to delete user")

        // Provide a friendlier message for foreign key constraint failures
        if (err.message.includes('Database error deleting user')) {
            return {
                success: false,
                error: "Cannot delete user: They have existing attendance, payment, or log records. Please 'Deactivate' this user instead to preserve system history."
            }
        }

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
        await requireSuperAdmin()

        const passwordRegex = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/
        if (!passwordRegex.test(newPassword)) {
            return { success: false, error: "Password must be at least 8 characters, contain an uppercase letter, a number, and a special character." }
        }

        const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
            password: newPassword
        })
        if (error) throw error
        return { success: true }
    } catch (error: unknown) {
        const err = error as Error
        logger.error({ err, userId }, "Failed to reset password")
        return { success: false, error: err.message }
    }
}

/**
 * Server Action: Toggle User Deactivation Status
 */
export async function toggleUserStatus(userId: string, isActive: boolean) {
    try {
        await requireSuperAdmin()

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
        logger.error({ err, userId }, "Failed to toggle status")
        return { success: false, error: err.message }
    }
}
