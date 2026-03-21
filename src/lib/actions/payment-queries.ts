'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createLogger } from "@/lib/logger";
const logger = createLogger("payment-queries");


export interface PaymentQueryOptions {
    searchTerm?: string
    projectId?: string
    paymentType?: string
    employeeId?: string
    page?: number
    pageSize?: number
}

export async function getPaymentHistory(options: PaymentQueryOptions) {
    try {
        const supabase = await createServerClient()

        const {
            searchTerm = '',
            projectId = 'all',
            paymentType = 'all',
            employeeId = 'all',
            page = 1,
            pageSize = 12
        } = options

        let query = supabase
            .from('payment_records')
            .select(`
                *,
                employee:profiles!pr_employee_fkey(full_name, role),
                project:projects(name),
                recorded_by_user:profiles!pr_recorded_by_fkey(full_name)
            `, { count: 'exact' })

        // Apply filters
        if (projectId !== 'all') {
            if (projectId === 'none') {
                query = query.is('project_id', null)
            } else {
                query = query.eq('project_id', projectId)
            }
        }

        if (paymentType !== 'all') {
            query = query.eq('payment_type', paymentType)
        }

        if (employeeId !== 'all') {
            query = query.eq('employee_id', employeeId)
        }

        if (searchTerm) {
            // Can search by notes or reference_no
            query = query.or(`notes.ilike.%${searchTerm}%,reference_no.ilike.%${searchTerm}%`)
        }

        // Apply pagination
        const from = (page - 1) * pageSize
        const to = from + pageSize - 1

        query = query.order('payment_date', { ascending: false }).order('created_at', { ascending: false }).range(from, to)

        const { data, count, error } = await query

        if (error) throw new Error(error.message)

        return {
            success: true,
            data: data || [],
            count: count || 0,
            totalPages: Math.ceil((count || 0) / pageSize)
        }
    } catch (error: any) {
        logger.error({ err: error }, "Payment History Error:")
        return { success: false, error: error.message || "Failed to fetch payments", data: [], count: 0, totalPages: 0 }
    }
}
