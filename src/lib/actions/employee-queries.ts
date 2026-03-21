'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createLogger } from "@/lib/logger";
const logger = createLogger("employee-queries");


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

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")
        
        const { data: curProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        
        let query = supabase
            .from('profiles')
            .select(`
                *,
                department:departments(name),
                designation:designations(title)
            `, { count: 'exact' })

        // 🔒 RBAC SCOPING: Editor only sees employees from their projects
        if (curProfile?.role === 'editor') {
            const { data: assignments } = await supabase
                .from('employee_project_assignments')
                .select('project_id')
                .eq('employee_id', user.id)
                .eq('is_active', true)
                
            const projectIds = assignments?.map(a => a.project_id) || []
            
            if (projectIds.length === 0) {
                query = query.eq('id', '00000000-0000-0000-0000-000000000000')
            } else {
                const { data: empAssignments } = await supabase
                    .from('employee_project_assignments')
                    .select('employee_id')
                    .in('project_id', projectIds)
                    .eq('is_active', true)
                    
                const empIds = empAssignments?.map(a => a.employee_id) || []
                empIds.push(user.id) // always include self
                
                query = query.in('id', [...new Set(empIds)])
            }
        }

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
        logger.error({ err: error }, "Employee Directory Error:")
        return { success: false, error: error.message || "Failed to fetch employees", data: [], count: 0, totalPages: 0 }
    }
}
