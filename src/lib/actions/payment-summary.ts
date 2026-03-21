'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { createLogger } from "@/lib/logger";
const logger = createLogger("payment-summary");


export async function getEmployeePaymentSummary(employeeId: string) {
    try {
        const supabase = await createServerClient()

        // 1. Get total paid in the last 12 months/overall
        const { data: payments, error: paymentError } = await supabase
            .from('payment_records')
            .select('amount')
            .eq('employee_id', employeeId)

        if (paymentError) throw new Error(paymentError.message)

        const totalPaid = payments?.reduce((acc, p) => acc + Number(p.amount), 0) || 0

        // 2. Get outstanding advances (status = approved or paid?), actually pending/approved/paid are statuses. 
        // If it's an advance, is it recovered? We added `is_recovered` to schema but didn't necessarily use it in the form.
        // Let's just sum all advances that are NOT 'rejected' or 'paid' (paid means recovered? No, paid means the advance was given).
        // Let's assume 'pending' and 'approved' are money the employee has taken but hasn't paid back via salary deduction yet. Wait, if it's 'approved' it means they got the money.
        // Let's just use `is_recovered: false` and `status: 'approved' | 'paid'`.
        const { data: advances, error: advError } = await supabase
            .from('salary_advances')
            .select('amount, is_recovered, status')
            .eq('user_id', employeeId)
            .in('status', ['approved', 'paid'])
            .eq('is_recovered', false)

        if (advError) throw new Error(advError.message)

        const outstandingAdvances = advances?.reduce((acc, a) => acc + Number(a.amount), 0) || 0

        return {
            success: true,
            totalPaid,
            outstandingAdvances
        }
    } catch (error: any) {
        logger.error({ err: error }, "Payment Summary Error:")
        return { success: false, error: error.message, totalPaid: 0, outstandingAdvances: 0 }
    }
}
