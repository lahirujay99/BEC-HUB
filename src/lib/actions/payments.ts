'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { logAuditAction } from "@/lib/audit"
import { PaymentSchema } from "@/lib/validations/user"
import { createNotification } from "@/lib/actions/notifications"
import { createLogger } from "@/lib/logger"

const logger = createLogger('payments')

export async function recordPayment(formData: FormData) {
    const supabase = await createServerClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { success: false, error: "Unauthorized" }
    }

    const employee_id = formData.get('employee_id') as string
    let project_id = formData.get('project_id') as string | null
    if (project_id === 'none') project_id = null
    const amount = parseFloat(formData.get('amount') as string)
    const payment_type = formData.get('payment_type') as string
    const payment_method = formData.get('payment_method') as string
    const payment_date = formData.get('payment_date') as string
    const reference_no = formData.get('reference_no') as string
    const notes = formData.get('notes') as string

    const validated = PaymentSchema.safeParse({ employee_id, project_id, amount, payment_type, payment_method, payment_date, reference_no, notes })
    if (!validated.success) return { success: false, error: validated.error.issues[0].message }

    try {
        const { data: record, error } = await supabase
            .from('payment_records')
            .insert({
                employee_id,
                project_id,
                amount,
                payment_type,
                payment_method,
                payment_date,
                reference_no,
                notes,
                recorded_by: user.id
            })
            .select('id').single()

        if (error) throw new Error(error.message)

        await logAuditAction({
            action: 'CREATE',
            entityType: 'payment',
            entityId: record.id,
            changes: { employee_id, project_id, amount, payment_type, payment_method, payment_date }
        })

        // Notify editors/executives about the new payment
        const { data: execs } = await supabase
            .from('profiles')
            .select('id')
            .in('role', ['editor', 'executive'])

        if (execs) {
            await Promise.all(
                execs
                    .filter(e => e.id !== user.id) // Exclude recorder
                    .map(e => createNotification(
                        e.id,
                        'Payment Recorded',
                        `A ${payment_type} payment of Rs. ${amount.toLocaleString()} was recorded.`,
                        'payment',
                        record.id,
                        '/dashboard/hr/payments'
                    ))
            )
        }

        revalidatePath('/dashboard/hr')
        return { success: true }
    } catch (error: any) {
        logger.error({ err: error, formData: Object.fromEntries(formData.entries()) }, "Record payment error");
        return { success: false, error: error.message || "Failed to record payment" }
    }
}
