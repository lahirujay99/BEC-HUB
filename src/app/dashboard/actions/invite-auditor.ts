'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'
import { requireEditor } from '@/lib/auth-check'
import { logAuditAction } from '@/lib/audit'

export async function inviteAuditor(email: string, fullName: string, projectId?: string) {
    try {
        // 1. Ensure the caller has permission to invite users
        const caller = await requireEditor()
        const supabaseClient = await createClient()

        // 2. Use Admin Client to bypass RLS and invite user securely
        const adminClient = createAdminClient()

        // We send the invite and optionally attach metadata
        const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
            redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/auth/callback?next=/reset-password`,
            data: {
                full_name: fullName,
                role: 'auditor' // Some triggers check metadata
            }
        })

        if (inviteError) {
            console.error("Invite error:", inviteError)
            return { success: false, message: inviteError.message }
        }

        const newUserId = inviteData.user.id

        // 3. Forcefully update the public.profiles table to override the trigger's 'laborer' default
        const { error: profileError } = await adminClient
            .from('profiles')
            .update({
                role: 'auditor',
                full_name: fullName,
                is_active: true
            })
            .eq('id', newUserId)

        if (profileError) {
            console.error("Failed to update profile to auditor:", profileError)
            // Non-fatal, but we should log it
        }

        // 4. Optionally map the auditor to a specific project
        if (projectId) {
            const { error: permissionError } = await adminClient
                .from('employee_project_assignments')
                .insert({
                    project_id: projectId,
                    employee_id: newUserId,
                    role_on_project: 'auditor',
                    assigned_by: caller.id,
                    is_active: true
                })

            if (permissionError) {
                console.error("Failed to assign project permissions:", permissionError)
            }
        }

        // 5. Log the action
        await logAuditAction({
            action: 'INVITED_AUDITOR',
            entityType: 'profile',
            entityId: newUserId,
            changes: { email, project_id: projectId }
        })

        return { success: true, message: `Successfully invited ${email} as an Auditor.` }

    } catch (error: any) {
        console.error("Auditor invite exception:", error)
        return { success: false, message: error.message || 'Failed to invite user.' }
    }
}
