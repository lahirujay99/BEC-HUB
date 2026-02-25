'use client'

import { useEffect, useState } from "react"
import { createClient } from "@/utils/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, UserCheck, UserX, Clock } from "lucide-react"
import { format } from "date-fns"

export function AttendanceSummaryCards() {
    const [summary, setSummary] = useState({
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
        onLeave: 0
    })
    const supabase = createClient()

    useEffect(() => {
        async function fetchSummary() {
            const today = format(new Date(), 'yyyy-MM-dd')

            // Get total active employees needing attendance marked
            const { count: totalEmployees } = await supabase
                .from('profiles')
                .select('id', { count: 'exact' })
                .eq('is_active', true)
                .in('role', ['laborer', 'editor', 'viewer', 'auditor'])

            // Get today's attendance records
            const { data: records } = await supabase
                .from('attendance_records')
                .select('status')
                .eq('attendance_date', today)

            if (records) {
                const presentCount = records.filter(r => ['present', 'half_day'].includes(r.status)).length
                const absentCount = records.filter(r => r.status === 'absent').length
                const lateCount = records.filter(r => r.status === 'late').length
                const leaveCount = records.filter(r => r.status === 'leave').length

                setSummary({
                    total: totalEmployees || 0,
                    present: presentCount,
                    absent: absentCount,
                    late: lateCount,
                    onLeave: leaveCount
                })
            }
        }

        fetchSummary()
    }, [supabase])

    const attendanceRate = summary.total > 0
        ? Math.round(((summary.present + summary.late) / summary.total) * 100)
        : 0

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-slate-500">Present Today</CardTitle>
                    <UserCheck className="h-4 w-4 text-emerald-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-slate-900">{summary.present + summary.late} <span className="text-sm font-normal text-slate-500">/ {summary.total}</span></div>
                    <p className="text-xs text-slate-500 mt-1">
                        {attendanceRate}% attendance rate
                    </p>
                </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-slate-500">Absent</CardTitle>
                    <UserX className="h-4 w-4 text-rose-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-slate-900">{summary.absent}</div>
                    <p className="text-xs text-rose-600 font-medium mt-1">
                        Unplanned absences
                    </p>
                </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-slate-500">Late Arrivals</CardTitle>
                    <Clock className="h-4 w-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-slate-900">{summary.late}</div>
                    <p className="text-xs text-amber-600 font-medium mt-1">
                        Marked as late today
                    </p>
                </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-sm">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-slate-500">On Leave</CardTitle>
                    <Users className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-slate-900">{summary.onLeave}</div>
                    <p className="text-xs text-blue-600 font-medium mt-1">
                        Approved leaves
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
