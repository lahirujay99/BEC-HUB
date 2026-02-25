'use client'

import { useEffect, useState } from "react"
import { createClient } from "@/utils/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Umbrella } from "lucide-react"
import { ProgressBar } from "@/components/ui/progress"

interface LeaveBalanceCardProps {
    employeeId: string
    employeeName: string
}

export function LeaveBalanceCard({ employeeId, employeeName }: LeaveBalanceCardProps) {
    const [balances, setBalances] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        async function fetchBalances() {
            setLoading(true)

            // 1. Get Leave Types
            const { data: leaveTypes } = await supabase
                .from('leave_types')
                .select('*')
                .eq('is_active', true)

            if (!leaveTypes) {
                setLoading(false)
                return
            }

            // 2. Get Approved Leave Requests for this employee in the current year
            const currentYear = new Date().getFullYear()
            const startOfYear = `${currentYear}-01-01`
            const endOfYear = `${currentYear}-12-31`

            const { data: requests } = await supabase
                .from('leave_requests')
                .select('leave_type_id, total_days')
                .eq('employee_id', employeeId)
                .eq('status', 'approved')
                .gte('start_date', startOfYear)
                .lte('start_date', endOfYear)

            // 3. Calculate Balances
            const calculatedBalances = leaveTypes.map(lt => {
                const used = requests
                    ?.filter(req => req.leave_type_id === lt.id)
                    .reduce((acc, req) => acc + (req.total_days || 0), 0) || 0

                return {
                    id: lt.id,
                    name: lt.name,
                    color: lt.color || '#ccc',
                    allowed: lt.default_days_per_year,
                    used: used,
                    remaining: lt.default_days_per_year - used,
                    percentage: lt.default_days_per_year > 0 ? Math.min(100, Math.round((used / lt.default_days_per_year) * 100)) : 0
                }
            }).filter(b => b.allowed > 0) // Only show types that have a quota

            setBalances(calculatedBalances)
            setLoading(false)
        }

        if (employeeId && employeeId !== 'all') {
            fetchBalances()
        } else {
            setBalances([])
            setLoading(false)
        }
    }, [employeeId, supabase])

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

    if (balances.length === 0) return null

    return (
        <Card className="w-full bg-white border-slate-200 shadow-sm">
            <CardHeader className="bg-slate-50 border-b border-slate-100 py-3 pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold text-slate-800">
                    {employeeName}&apos;s Leave Balances ({new Date().getFullYear()})
                </CardTitle>
                <Umbrella className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {balances.map(balance => (
                    <div key={balance.id} className="space-y-2">
                        <div className="flex justify-between items-center text-sm">
                            <div className="flex items-center gap-1.5 font-medium text-slate-700">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: balance.color }} />
                                {balance.name}
                            </div>
                            <div className="text-slate-500">
                                <span className={balance.remaining <= 2 ? "text-rose-600 font-bold" : "font-medium text-slate-900"}>{balance.remaining}</span> / {balance.allowed}
                            </div>
                        </div>
                        <ProgressBar value={balance.percentage} max={100} className="h-2" showLabel={false} />
                    </div>
                ))}
            </CardContent>
        </Card>
    )
}
