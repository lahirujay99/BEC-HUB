'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"

export interface EmployeeQueryOptions {
    searchTerm?: string
    departmentId?: string
    role?: string
    status?: 'active' | 'inactive' | 'all'
    page?: number
    pageSize?: number
}

export async function getEmployeeDirectory(options: EmployeeQueryOptions) {
    try {
        const supabase = await createServerClient()

        const {
            searchTerm = '',
            departmentId = 'all',
            role = 'all',
            status = 'active',
            page = 1,
            pageSize = 12
        } = options

        let query = supabase
            .from('profiles')
            .select(`
                *,
                department:departments(name),
                designation:designations(title)
            `, { count: 'exact' })

        // Apply filters
        if (status !== 'all') {
            query = query.eq('is_active', status === 'active')
        }

        if (departmentId !== 'all') {
            query = query.eq('department_id', departmentId)
        }

        if (role !== 'all') {
            query = query.eq('role', role)
        }

        if (searchTerm) {
            query = query.or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,nic_number.ilike.%${searchTerm}%`)
        }

        // Apply pagination
        const from = (page - 1) * pageSize
        const to = from + pageSize - 1

        query = query.order('full_name', { ascending: true }).range(from, to)

        const { data, count, error } = await query

        if (error) throw new Error(error.message)

        return {
            success: true,
            data: data || [],
            count: count || 0,
            totalPages: Math.ceil((count || 0) / pageSize)
        }
    } catch (error: any) {
        console.error("Employee Directory Error:", error)
        return { success: false, error: error.message || "Failed to fetch employees", data: [], count: 0, totalPages: 0 }
    }
}
