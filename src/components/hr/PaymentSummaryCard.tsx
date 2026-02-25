'use client'

import { useEffect, useState } from "react"
import { getEmployeePaymentSummary } from "@/lib/actions/payment-summary"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Coins, Receipt } from "lucide-react"

interface PaymentSummaryCardProps {
    employeeId: string
    employeeName: string
}

export function PaymentSummaryCard({ employeeId, employeeName }: PaymentSummaryCardProps) {
    const [summary, setSummary] = useState<{ totalPaid: number, outstandingAdvances: number } | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchSummary() {
            setLoading(true)
            const result = await getEmployeePaymentSummary(employeeId)
            if (result.success) {
                setSummary({
                    totalPaid: result.totalPaid || 0,
                    outstandingAdvances: result.outstandingAdvances || 0
                })
            }
            setLoading(false)
        }

        if (employeeId && employeeId !== 'all') {
            fetchSummary()
        } else {
            setSummary(null)
            setLoading(false)
        }
    }, [employeeId])

    if (!employeeId || employeeId === 'all') return null

    if (loading) {
        return (
            <Card className="w-full bg-slate-50/50 animate-pulse border-slate-100 shadow-sm h-32">
                <CardContent className="h-full flex items-center justify-center text-slate-400">
                    <Loader2 className="h-6 w-6 animate-spin" />
                </CardContent>
            </Card>
        )
    }

    if (!summary) return null

    return (
        <Card className="w-full bg-white border-slate-200 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50 border-b border-slate-100 py-3 pb-3">
                <CardTitle className="text-sm font-semibold flex flex-row items-center justify-between text-slate-800">
                    <span>{employeeName}&apos;s Payment Summary</span>
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-100">
                    <div className="flex-1 p-4 flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                                <Coins className="h-4 w-4 text-emerald-500" /> Total Paid
                            </p>
                            <h3 className="text-2xl font-bold text-slate-900">
                                {new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(summary.totalPaid)}
                            </h3>
                        </div>
                    </div>
                    <div className="flex-1 p-4 flex items-center justify-between bg-rose-50/30">
                        <div>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                                <Receipt className="h-4 w-4 text-amber-500" /> Outstanding Advances
                            </p>
                            <h3 className="text-2xl font-bold text-rose-600">
                                {new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(summary.outstandingAdvances)}
                            </h3>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
