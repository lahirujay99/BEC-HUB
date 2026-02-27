import { createClient as createServerClient } from "@/utils/supabase/server"
import { createAdminClient } from "@/utils/supabase/admin"

type AuditLogInput = {
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | string
    entityType: 'profile' | 'project' | 'department' | 'designation' | 'leave_type' | 'payment' | 'advance' | 'attendance' | string
    entityId?: string
    changes?: any
}

export async function logAuditAction(input: AuditLogInput) {
    try {
        const supabase = await createServerClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            console.warn("Audit Log: No associated user found. Skipping log.")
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
                performed_by: user.id,
                action: input.action,
                entity_type: input.entityType,
                entity_id: input.entityId || null,
                changes: input.changes || null,
                user_agent: userAgent,
                ip_address: ipAddress
            })

        if (error) {
            console.error("Failed to insert audit log:", error)
        }
    } catch (error) {
        console.error("Audit log exception:", error)
    }
}
