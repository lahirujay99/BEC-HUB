'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createClient } from "@supabase/supabase-js"
import { requireEditor } from "@/lib/auth-check"
import { logAuditAction } from "@/lib/audit"
import { UserSchema } from "@/lib/validations/user"
import { createLogger } from "@/lib/logger"

const logger = createLogger('user-management')

// Initialize Supabase Admin Client using the Service Role Key
// This bypasses RLS, so it MUST ONLY be used in secure server actions
// after strictly verifying the user's admin role.
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export interface SystemUserData {
    email: string;
    password?: string;
    fullName: string;
    role: string;
    projectIds?: string[];
    phone?: string;
    nic_number?: string;
    address?: string;
    department_id?: string;
    designation_id?: string;
    employment_type?: string;
}

/**
 * Server Action: Create New User (Shared across HR and Settings)
 */
export async function createSystemUser(data: SystemUserData) {
    try {
        // 1. SECURITY: Verify user is authenticated AND is an Editor
        const currentUser = await requireEditor()

        const validated = UserSchema.safeParse(data)
        if (!validated.success) {
            return { success: false, error: validated.error.issues[0].message }
        }

        const INVITE_ROLES = ['auditor', 'editor', 'executive', 'viewer']
        const PASSWORD_ROLES = ['laborer']

        let newUserId: string;

        if (INVITE_ROLES.includes(data.role)) {
            // 2A. Create Auth User via Invitation
            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
                data.email,
                {
                    data: { full_name: data.fullName, role: data.role },
                    // Pointing to /join instead of /auth/confirm for the new OTP flow
                    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/join`,
                }
            )

            if (authError || !authData.user) {
                logger.error({ err: authError, email: data.email, role: data.role }, "Auth Invite Error");
                if (authError?.message?.includes('already been registered')) {
                    throw new Error("A user with this email already exists. Please use a different email or delete the existing account first.")
                }
                throw new Error(authError?.message || "Failed to invite user in Auth system")
            }
            newUserId = authData.user.id;
        } else {
            // 2B. Create Auth User immediately with manual password
            if (!data.password) {
                throw new Error("Password is required for laborer accounts.")
            }
            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
                email: data.email,
                password: data.password,
                email_confirm: true, // Auto-confirm since they are manually created
                user_metadata: { full_name: data.fullName, role: data.role }
            })

            if (authError || !authData.user) {
                logger.error({ err: authError, email: data.email, role: data.role }, "Auth Create Error");
                if (authError?.message?.includes('already been registered')) {
                    throw new Error("A user with this email already exists. Please use a different email or delete the existing account first.")
                }
                throw new Error(authError?.message || "Failed to create user in Auth system")
            }
            newUserId = authData.user.id;
        }

        const profileData = {
            full_name: data.fullName,
            role: data.role,
            phone: data.phone || null,
            nic_number: data.nic_number || null,
            address: data.address || null,
            department_id: data.department_id || null,
            designation_id: data.designation_id || null,
            employment_type: data.employment_type || 'permanent'
        };

        // 3. Update/Insert Profile
        const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update(profileData)
            .eq('id', newUserId)

        if (profileError) {
            const { error: insertError } = await supabaseAdmin.from('profiles').insert({
                id: newUserId,
                email: data.email,
                ...profileData
            })
            if (insertError) {
                logger.error({ err: insertError, profileData }, "Profile insert error");
                throw new Error("User auth created, but profile update failed.")
            }
        }

        // 4. Auditor Projects Permissions
        if (data.role === 'auditor' && data.projectIds && data.projectIds.length > 0) {
            const permissions = data.projectIds.map(projectId => ({
                project_id: projectId,
                employee_id: newUserId,
                assigned_by: currentUser.id,
                role_on_project: 'auditor',
                is_active: true
            }))

            const { error: permError } = await supabaseAdmin.from('employee_project_assignments').insert(permissions)
            if (permError) {
                logger.error({ err: permError, permissions }, "Perm error");
                throw new Error("User created, but project permissions failed.")
            }
        }

        await logAuditAction({
            action: 'CREATE',
            entityType: 'profile',
            entityId: newUserId,
            changes: { email: data.email, role: data.role, fullName: data.fullName }
        })

        return { success: true }
    } catch (error: unknown) {
        const err = error as Error
        logger.error({ err, data }, "Failed to create user");
        return { success: false, error: err.message }
    }
}
