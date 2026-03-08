import { createClient as createServerClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"
import { createLogger } from "@/lib/logger"

const logger = createLogger('audit')

type AuditLogInput = {
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'PASSWORD_RESET_REQUEST' | 'PASSWORD_CHANGED' | 'INVITED_AUDITOR' | string
    entityType: 'profile' | 'project' | 'department' | 'designation' | 'leave_type' | 'payment' | 'advance' | 'attendance' | 'auth' | string
    entityId?: string
    changes?: any
}

export async function logAuditAction(input: AuditLogInput) {
    try {
        const supabase = await createServerClient()
        const { data: { user } } = await supabase.auth.getUser()

        // 1. If user is found normally, use it
        // 2. Fallback to manually passed ID if there's no auth session yet (like failed login or reset request)
        const performedById = user?.id || (input.changes?.user_id as string | undefined);

        if (!performedById) {
            logger.warn({ input }, "Audit Log: No associated user context found. Skipping log.")
            return
        }

        // We can optionally capture IP and user agent if passed down from headers
        // Since this is called within Server Actions, we'd need Next.js headers() 
        // which we can import:
        const { headers } = await import("next/headers")
        const headersList = await headers()
        const userAgent = headersList.get('user-agent') || 'Unknown'
        const ipAddress = headersList.get('x-forwarded-for') || 'Unknown'

        const adminClient = createAdminClient()

        const { error } = await adminClient
            .from('admin_audit_logs')
            .insert({
                performed_by: performedById,
                action: input.action,
                entity_type: input.entityType,
                entity_id: input.entityId || null,
                changes: input.changes || null,
                user_agent: userAgent,
                ip_address: ipAddress
            })

        if (error) {
            logger.error({ err: error, input }, "Failed to insert audit log")
        }
    } catch (error) {
        logger.error({ err: error, input }, "Audit log exception")
    }
}
