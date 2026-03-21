'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createClient } from "@supabase/supabase-js"
import { requireSuperAdmin } from "@/lib/auth-check"
import { logAuditAction } from "@/lib/audit"
import { createLogger } from "@/lib/logger";
const logger = createLogger("employee-assignments");


const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function assignEmployeeToProject(data: {
    employee_id: string
    project_id: string
    role_on_project?: string
    assigned_from?: string
    assigned_until?: string
}) {
    try {
        const currentUser = await requireSuperAdmin()

        if (!data.employee_id || !data.project_id) {
            return { success: false, error: "Missing required fields" }
        }

        const { data: assignmentData, error } = await supabaseAdmin.from('employee_project_assignments').insert({
            employee_id: data.employee_id,
            project_id: data.project_id,
            role_on_project: data.role_on_project || null,
            assigned_from: data.assigned_from || new Date().toISOString().split('T')[0],
            assigned_until: data.assigned_until || null,
            assigned_by: currentUser.id
        }).select('id').single()

        if (error) throw new Error(error.message)

        await logAuditAction({
            action: 'CREATE',
            entityType: 'employee_project_assignment',
            entityId: assignmentData.id,
            changes: { employee_id: data.employee_id, project_id: data.project_id, role_on_project: data.role_on_project }
        })

        return { success: true, message: "Employee assigned successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Assignment Error:")
        return { success: false, error: error.message || "Failed to assign employee" }
    }
}

export async function removeEmployeeAssignment(assignment_id: string) {
    try {
        await requireSuperAdmin()
        const { error } = await supabaseAdmin
            .from('employee_project_assignments')
            .delete()
            .eq('id', assignment_id)

        if (error) throw new Error(error.message)

        await logAuditAction({
            action: 'DELETE',
            entityType: 'employee_project_assignment',
            entityId: assignment_id
        })

        return { success: true, message: "Assignment removed" }
    } catch (error: any) {
        logger.error({ err: error }, "Remove Assignment Error:")
        return { success: false, error: error.message || "Failed to remove assignment" }
    }
}

export async function updateAssignmentStatus(assignment_id: string, is_active: boolean) {
    try {
        await requireSuperAdmin()
        const { error } = await supabaseAdmin
            .from('employee_project_assignments')
            .update({ is_active })
            .eq('id', assignment_id)

        if (error) throw new Error(error.message)

        await logAuditAction({
            action: 'UPDATE',
            entityType: 'employee_project_assignment',
            entityId: assignment_id,
            changes: { is_active }
        })

        return { success: true, message: "Assignment status updated" }
    } catch (error: any) {
        logger.error({ err: error }, "Update Assignment Error:")
        return { success: false, error: error.message || "Failed to update assignment" }
    }
}
