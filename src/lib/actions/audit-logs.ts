'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createLogger } from "@/lib/logger";
const logger = createLogger("audit-logs");


export type AuditLogOptions = {
    page?: number
    limit?: number
    entityType?: string
    action?: string
    userId?: string
    startDate?: string
    endDate?: string
}

export async function getAuditLogs(options: AuditLogOptions = {}) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        const {
            page = 1,
            limit = 20,
            entityType,
            action,
            userId,
            startDate,
            endDate
        } = options

        let query = supabase
            .from('admin_audit_logs')
            .select(`
                *,
                profiles:performed_by (
                    id, full_name, email
                )
            `, { count: 'exact' })
            .order('created_at', { ascending: false })

        if (entityType && entityType !== 'all') {
            query = query.eq('entity_type', entityType)
        }
        if (action && action !== 'all') {
            query = query.eq('action', action)
        }
        if (userId && userId !== 'all') {
            query = query.eq('performed_by', userId)
        }
        if (startDate) {
            query = query.gte('created_at', `${startDate}T00:00:00Z`)
        }
        if (endDate) {
            query = query.lte('created_at', `${endDate}T23:59:59Z`)
        }

        const from = (page - 1) * limit
        const to = from + limit - 1

        const { data, count, error } = await query.range(from, to)

        if (error) throw error

        return {
            success: true,
            logs: data || [],
            totalCount: count || 0,
            totalPages: count ? Math.ceil(count / limit) : 0
        }
    } catch (error: any) {
        logger.error({ err: error }, "Fetch Audit Logs Error:")
        return { success: false, message: error.message || "Failed to fetch audit logs" }
    }
}
