'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { logAuditAction } from "@/lib/audit"
import { LeaveTypeSchema } from "@/lib/validations/user"
import { createLogger } from "@/lib/logger";
const logger = createLogger("leave-management");


export async function submitLeaveRequest(formData: FormData) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()

        // Editor or specific user can submit. But let's assume specific user is employeeId for now, 
        // Or if HR is submitting on behalf, they can pick employee_id. Let's get it from form.
        const employeeId = formData.get('employee_id') as string // User ID for self, or target ID for HR
        const leaveTypeId = formData.get('leave_type_id') as string
        const startDate = formData.get('start_date') as string
        const endDate = formData.get('end_date') as string
        const totalDays = Number(formData.get('total_days'))
        const reason = formData.get('reason') as string

        if (!employeeId || !leaveTypeId || !startDate || !endDate || totalDays <= 0) {
            return { success: false, message: "Missing required fields or invalid days." }
        }

        const { data, error } = await supabase
            .from('leave_requests')
            .insert({
                employee_id: employeeId,
                leave_type_id: leaveTypeId,
                start_date: startDate,
                end_date: endDate,
                total_days: totalDays,
                reason: reason,
                status: 'pending'
            })
            .select('id').single()

        if (error) throw new Error(error.message)

        await logAuditAction({
            action: 'CREATE',
            entityType: 'leave_request',
            entityId: data.id,
            changes: { employeeId, leaveTypeId, startDate, endDate, totalDays, status: 'pending' }
        })

        revalidatePath('/dashboard/hr')
        return { success: true, message: "Leave request submitted successfully." }
    } catch (error: any) {
        logger.error({ err: error }, "Leave Request Error:")
        return { success: false, message: error.message || "Failed to submit leave request." }
    }
}

export async function processLeaveRequest(requestId: string, action: 'approve' | 'reject', notes?: string) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) return { success: false, message: "Unauthorized" }

        // Only editor can approve/reject
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(profile?.role || '')) {
            return { success: false, message: "Insufficient permissions" }
        }

        const { error } = await supabase
            .from('leave_requests')
            .update({
                status: action === 'approve' ? 'approved' : 'rejected',
                approved_by: user.id,
                approved_at: new Date().toISOString(),
                notes: notes || null
            })
            .eq('id', requestId)

        if (error) throw new Error(error.message)

        await logAuditAction({
            action: 'UPDATE',
            entityType: 'leave_request',
            entityId: requestId,
            changes: { status: action === 'approve' ? 'approved' : 'rejected', notes }
        })

        revalidatePath('/dashboard/hr')
        return { success: true, message: `Leave request ${action}d successfully.` }
    } catch (error: any) {
        logger.error({ err: error }, "Process Leave Error:")
        return { success: false, message: error.message || "Failed to process leave request." }
    }
}

export async function createLeaveType(formData: FormData) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(profile?.role || '')) throw new Error("Insufficient permissions")

        const name = formData.get('name') as string
        const color = formData.get('color') as string
        const default_days_per_year = Number(formData.get('default_days_per_year')) || 0
        const is_active = formData.get('is_active') === 'on' || formData.get('is_active') === 'true'

        const validated = LeaveTypeSchema.safeParse({ name, default_days_per_year, color: color || undefined, is_active })
        if (!validated.success) return { success: false, message: validated.error.issues[0].message }

        const { data, error } = await supabase
            .from('leave_types')
            .insert({ name, color, default_days_per_year, is_active })
            .select('id').single()

        if (error) throw error

        await logAuditAction({
            action: 'CREATE',
            entityType: 'leave_type',
            entityId: data.id,
            changes: { name, color, default_days_per_year, is_active }
        })

        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Leave type created successfully." }
    } catch (error: any) {
        logger.error({ err: error }, "Create Leave Type Error:")
        return { success: false, message: error.message || "Failed to create leave type." }
    }
}

export async function updateLeaveType(id: string, formData: FormData) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(profile?.role || '')) throw new Error("Insufficient permissions")

        const name = formData.get('name') as string
        const color = formData.get('color') as string
        const default_days_per_year = Number(formData.get('default_days_per_year')) || 0
        const is_active = formData.get('is_active') === 'on' || formData.get('is_active') === 'true'

        const validated = LeaveTypeSchema.safeParse({ name, default_days_per_year, color: color || undefined, is_active })
        if (!validated.success) return { success: false, message: validated.error.issues[0].message }

        const { error } = await supabase
            .from('leave_types')
            .update({ name, color, default_days_per_year, is_active })
            .eq('id', id)

        if (error) throw error

        await logAuditAction({
            action: 'UPDATE',
            entityType: 'leave_type',
            entityId: id,
            changes: { name, color, default_days_per_year, is_active }
        })

        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Leave type updated successfully." }
    } catch (error: any) {
        logger.error({ err: error }, "Update Leave Type Error:")
        return { success: false, message: error.message || "Failed to update leave type." }
    }
}

export async function deleteLeaveType(id: string) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(profile?.role || '')) throw new Error("Insufficient permissions")

        const { error } = await supabase
            .from('leave_types')
            .delete()
            .eq('id', id)

        if (error) {
            if (error.code === '23503') return { success: false, message: "Cannot delete leave type in use. Deactivate it instead." }
            throw error
        }

        await logAuditAction({
            action: 'DELETE',
            entityType: 'leave_type',
            entityId: id
        })

        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Leave type deleted successfully." }
    } catch (error: any) {
        logger.error({ err: error }, "Delete Leave Type Error:")
        return { success: false, message: error.message || "Failed to delete leave type." }
    }
}

export async function getLeaveTypes() {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data, error } = await supabase
            .from('leave_types')
            .select('*')
            .eq('is_active', true)

        if (error) throw new Error(error.message)
        return { success: true, leaveTypes: data }
    } catch (error: any) {
        logger.error({ err: error }, "Get Leave Types Error:")
        return { success: false, leaveTypes: [] }
    }
}

export interface LeaveQueryOptions {
    status?: string
    employeeId?: string
    page?: number
    limit?: number
}

export async function getLeaveRequests(options: LeaveQueryOptions = {}) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { status, employeeId, page = 1, limit = 10 } = options

        let query = supabase
            .from('leave_requests')
            .select(`
                *,
                employee:profiles!leave_employee_fkey(id, full_name, role),
                leave_type:leave_types(id, name, color),
                approver:profiles!leave_approved_by_fkey(id, full_name)
            `, { count: 'exact' })
            .order('created_at', { ascending: false })

        if (status && status !== 'all') {
            query = query.eq('status', status)
        }
        if (employeeId && employeeId !== 'all') {
            query = query.eq('employee_id', employeeId)
        }

        const from = (page - 1) * limit
        const to = from + limit - 1
        query = query.range(from, to)

        const { data, error, count } = await query

        if (error) throw new Error(error.message)

        return { success: true, requests: data, total: count || 0, error: null }
    } catch (error: any) {
        logger.error({ err: error }, "Fetch Leave Requests Error:")
        return { success: false, requests: [], total: 0, error: error.message }
    }
}
