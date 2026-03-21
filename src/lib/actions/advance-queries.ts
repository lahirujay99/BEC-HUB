'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createLogger } from "@/lib/logger";
const logger = createLogger("advance-queries");


export interface AdvanceQueryOptions {
    searchTerm?: string
    projectId?: string
    status?: 'pending' | 'approved' | 'rejected' | 'paid' | 'all'
    employeeId?: string
    page?: number
    pageSize?: number
}

export async function getAdvanceHistory(options: AdvanceQueryOptions) {
    try {
        const supabase = await createServerClient()

        const {
            searchTerm = '',
            projectId = 'all',
            status = 'all',
            employeeId = 'all',
            page = 1,
            pageSize = 12
        } = options

        let query = supabase
            .from('salary_advances')
            .select(`
                *,
                employee:profiles!user_id(full_name, role),
                project:projects(name),
                approved_by_user:profiles!approved_by(full_name)
            `, { count: 'exact' })

        // Apply filters
        if (projectId !== 'all') {
            if (projectId === 'none') {
                query = query.is('project_id', null)
            } else {
                query = query.eq('project_id', projectId)
            }
        }

        if (status !== 'all') {
            query = query.eq('status', status)
        }

        if (employeeId !== 'all') {
            query = query.eq('user_id', employeeId)
        }

        if (searchTerm) {
            query = query.ilike('notes', `%${searchTerm}%`)
        }

        // Apply pagination
        const from = (page - 1) * pageSize
        const to = from + pageSize - 1

        query = query.order('created_at', { ascending: false }).range(from, to)

        const { data, count, error } = await query

        if (error) throw new Error(error.message)

        return {
            success: true,
            data: data || [],
            count: count || 0,
            totalPages: Math.ceil((count || 0) / pageSize)
        }
    } catch (error: any) {
        logger.error({ err: error }, "Advance History Error:")
        return { success: false, error: error.message || "Failed to fetch advances", data: [], count: 0, totalPages: 0 }
    }
}
