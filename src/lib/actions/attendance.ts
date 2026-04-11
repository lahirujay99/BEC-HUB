'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { logAuditAction } from "@/lib/audit"
import { createNotification } from "@/lib/actions/notifications"
import { createLogger } from "@/lib/logger";
const logger = createLogger("attendance");


export interface AttendanceQueryOptions {
    startDate: string
    endDate: string
    projectId?: string
    departmentId?: string
}

export async function getAttendanceData(options: AttendanceQueryOptions) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { startDate, endDate, projectId, departmentId } = options

        // Fetch employees based on filters
        let empQuery = supabase
            .from('profiles')
            .select('id, full_name, role, department_id')
            .eq('is_active', true)
            .in('role', ['laborer', 'editor', 'auditor']) // All active employees

        if (departmentId && departmentId !== 'all') {
            empQuery = empQuery.eq('department_id', departmentId)
        }

        const { data: employees, error: empError } = await empQuery
        if (empError) throw new Error(empError.message)

        if (!employees || employees.length === 0) {
            return { success: true, employees: [], records: [] }
        }

        const employeeIds = employees.map(e => e.id)

        // Fetch attendance records for these employees in the date range
        let attQuery = supabase
            .from('attendance_records')
            .select('*')
            .gte('attendance_date', startDate)
            .lte('attendance_date', endDate)
            .in('employee_id', employeeIds)

        if (projectId && projectId !== 'all') {
            attQuery = attQuery.eq('project_id', projectId)
        }

        const { data: records, error: attError } = await attQuery
        if (attError) throw new Error(attError.message)

        return {
            success: true,
            employees,
            records: records || []
        }
    } catch (error: any) {
        logger.error({ err: error }, "Fetch Attendance Error:")
        return { success: false, error: error.message || "Failed to fetch attendance data", employees: [], records: [] }
    }
}

export interface AttendanceUpsertData {
    employee_id: string
    attendance_date: string
    status: 'present' | 'absent' | 'half_day' | 'late' | 'holiday' | 'leave'
    project_id?: string | null
    hours_worked?: number
    remarks?: string
}

export async function upsertAttendance(records: AttendanceUpsertData[]) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return { success: false, error: "Unauthorized" }
        }

        const recordsToUpsert = records.filter(r => r.status !== ('none' as any)).map(r => ({
            ...r,
            recorded_by: user.id,
            updated_at: new Date().toISOString()
        }))
        const recordsToDelete = records.filter(r => r.status === ('none' as any))

        // Process deletions first
        for (const record of recordsToDelete) {
            const { error: deleteError } = await supabase
                .from('attendance_records')
                .delete()
                .eq('employee_id', record.employee_id)
                .eq('attendance_date', record.attendance_date)

            if (deleteError) throw new Error(`Failed to clear attendance: ${deleteError.message}`)
        }

        // Process upserts next
        if (recordsToUpsert.length > 0) {
            const { error: upsertError } = await supabase
                .from('attendance_records')
                .upsert(recordsToUpsert, {
                    onConflict: 'employee_id,attendance_date',
                    ignoreDuplicates: false
                })

            if (upsertError) throw new Error(`Failed to save attendance: ${upsertError.message}`)
        }

        await logAuditAction({
            action: 'UPSERT',
            entityType: 'attendance',
            changes: { count: records.length }
        })

        // Only notify if more than 5 records were submitted (bulk update = worth notifying)
        if (records.length >= 5) {
            const { data: execs } = await supabase
                .from('profiles')
                .select('id')
                .in('role', ['executive'])

            if (execs) {
                await Promise.all(
                    execs
                        .filter(e => e.id !== user.id)
                        .map(e => createNotification(
                            e.id,
                            'Attendance Updated',
                            `${records.length} attendance records were recorded.`,
                            'attendance',
                            undefined,
                            '/dashboard/hr/attendance'
                        ))
                )
            }
        }

        return { success: true }
    } catch (error: any) {
        logger.error({ err: error }, "Upsert Attendance Error:")
        return { success: false, error: error.message || "Failed to save attendance" }
    }
}
