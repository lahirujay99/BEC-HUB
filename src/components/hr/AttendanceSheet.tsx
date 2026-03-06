'use client'

import { useState, useEffect, useCallback } from "react"
import { format, startOfWeek, addDays, isSameDay } from "date-fns"
import { CalendarIcon, Loader2, Save, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getAttendanceData, upsertAttendance, AttendanceUpsertData } from "@/lib/actions/attendance"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface AttendanceSheetProps {
    projects: { id: string, name: string }[]
    departments: { id: string, name: string }[]
    isExecutive?: boolean
}

const ATTENDANCE_STATUSES = [
    { value: 'present', label: 'P', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    { value: 'absent', label: 'A', color: 'bg-rose-100 text-rose-800 border-rose-200' },
    { value: 'half_day', label: 'HD', color: 'bg-amber-100 text-amber-800 border-amber-200' },
    { value: 'leave', label: 'L', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    { value: 'late', label: 'LT', color: 'bg-orange-100 text-orange-800 border-orange-200' },
    { value: 'holiday', label: 'H', color: 'bg-slate-100 text-slate-800 border-slate-200' }
]

export function AttendanceSheet({ projects, departments, isExecutive }: AttendanceSheetProps) {
    const [weekStart, setWeekStart] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }))
    const [departmentId, setDepartmentId] = useState<string>('all')
    const [projectId, setProjectId] = useState<string>('all')

    const [employees, setEmployees] = useState<any[]>([])
    const [records, setRecords] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)

    // Changes tracked locally before saving
    // key is `${employeeId}_${dateString}`, value is status object
    const [changes, setChanges] = useState<Record<string, AttendanceUpsertData>>({})

    const dates = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i))
    const startStr = format(dates[0], 'yyyy-MM-dd')
    const endStr = format(dates[6], 'yyyy-MM-dd')

    const loadData = useCallback(async () => {
        setLoading(true)
        setChanges({})
        const data = await getAttendanceData({
            startDate: startStr,
            endDate: endStr,
            departmentId: departmentId,
            projectId: projectId === 'all' ? undefined : projectId
        })

        if (data.success) {
            setEmployees(data.employees)
            setRecords(data.records)
        } else {
            toast.error(data.error || "Failed to load attendance")
        }
        setLoading(false)
    }, [startStr, endStr, departmentId, projectId])

    useEffect(() => {
        loadData()
    }, [loadData])

    const handleStatusChange = (employeeId: string, date: Date, status: string) => {
        const dateStr = format(date, 'yyyy-MM-dd')
        const key = `${employeeId}_${dateStr}`

        setChanges(prev => ({
            ...prev,
            [key]: {
                employee_id: employeeId,
                attendance_date: dateStr,
                status: status as any,
                project_id: projectId !== 'all' ? projectId : null
            }
        }))
    }

    const getStatusForCell = (employeeId: string, date: Date) => {
        const dateStr = format(date, 'yyyy-MM-dd')
        const key = `${employeeId}_${dateStr}`

        // Return unsaved change if exists
        if (changes[key]) return changes[key].status

        // Return saved record if exists
        const record = records.find(r => r.employee_id === employeeId && r.attendance_date === dateStr)
        return record ? record.status : ''
    }

    const saveChanges = async () => {
        const values = Object.values(changes)
        if (values.length === 0) return

        setSaving(true)
        const result = await upsertAttendance(values)
        if (result.success) {
            toast.success(`Saved ${values.length} attendance records`)
            await loadData() // Reload to get IDs and fresh data
        } else {
            toast.error(result.error || "Failed to save records")
        }
        setSaving(false)
    }

    return (
        <div className="space-y-6">
            {/* Controls */}
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="flex gap-2 items-center">
                    <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, -7))}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-[200px] justify-start text-left font-normal bg-slate-50">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {format(dates[0], 'MMM d')} - {format(dates[6], 'MMM d, yyyy')}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={weekStart}
                                onSelect={(d) => d && setWeekStart(startOfWeek(d, { weekStartsOn: 1 }))}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                    <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, 7))}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <Select value={departmentId} onValueChange={setDepartmentId}>
                        <SelectTrigger className="w-full sm:w-[180px]">
                            <SelectValue placeholder="Department" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Departments</SelectItem>
                            {departments.map(d => (
                                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={projectId} onValueChange={setProjectId}>
                        <SelectTrigger className="w-full sm:w-[180px]">
                            <SelectValue placeholder="Project" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Projects</SelectItem>
                            <SelectItem value="none">Office / General</SelectItem>
                            {projects.map(p => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {!isExecutive && (
                    <Button
                        onClick={saveChanges}
                        disabled={Object.keys(changes).length === 0 || saving}
                        className="bg-indigo-600 hover:bg-indigo-700 w-full md:w-auto"
                    >
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Save ({Object.keys(changes).length})
                    </Button>
                )}
            </div>

            {/* Grid */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                {/* Header Block */}
                <div className="border-b border-slate-100 px-6 py-5 flex items-center gap-3 bg-white">
                    <div className="p-2 bg-indigo-50 rounded-lg shrink-0">
                        <CalendarDays className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800">Attendance Sheet</h3>
                        <p className="text-sm text-slate-500">Manage employee attendance for the selected week.</p>
                    </div>
                </div>
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-700 bg-slate-50 border-b border-slate-200 sticky top-0 uppercase">
                        <tr>
                            <th className="px-4 py-3 font-semibold min-w-[200px] border-r border-slate-200 sticky left-0 bg-slate-50 z-10">
                                Employee
                            </th>
                            {dates.map((date, i) => (
                                <th key={i} className="px-2 py-3 text-center min-w-[100px] border-r border-slate-200 group">
                                    <div className="font-semibold text-slate-800">{format(date, 'EEE')}</div>
                                    <div className="text-slate-500 font-normal">{format(date, 'MMM d')}</div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading && employees.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="h-32 text-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mx-auto" />
                                </td>
                            </tr>
                        ) : employees.length > 0 ? (
                            employees.map(emp => (
                                <tr key={emp.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                                    <td className="px-4 py-3 font-medium text-slate-800 border-r border-slate-200 sticky left-0 bg-white shadow-[1px_0_0_0_#e2e8f0]">
                                        <div className="truncate w-full max-w-[180px]">{emp.full_name}</div>
                                        <div className="text-xs text-slate-500 capitalize">{emp.role}</div>
                                    </td>
                                    {dates.map((date, i) => {
                                        const currentStatus = getStatusForCell(emp.id, date)
                                        const isToday = isSameDay(date, new Date())
                                        const dateStr = format(date, 'yyyy-MM-dd')
                                        const hasUnsavedChange = !!changes[`${emp.id}_${dateStr}`]

                                        return (
                                            <td key={i} className={cn("px-2 py-2 border-r border-slate-200 relative align-middle", isToday && "bg-indigo-50/30")}>
                                                <Select
                                                    value={currentStatus || 'none'}
                                                    onValueChange={(val) => handleStatusChange(emp.id, date, val)}
                                                    disabled={isExecutive}
                                                >
                                                    <SelectTrigger className={cn(
                                                        "h-8 w-full border-transparent focus:ring-1 hover:border-slate-300 transition-colors shadow-none text-center px-1 font-medium",
                                                        !currentStatus && "text-transparent hover:text-slate-400 focus:text-slate-900",
                                                        ATTENDANCE_STATUSES.find(s => s.value === currentStatus)?.color,
                                                        hasUnsavedChange && "ring-1 ring-amber-400 ring-offset-1"
                                                    )}>
                                                        <SelectValue placeholder="-" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none" className="text-slate-400 text-center">- Clear -</SelectItem>
                                                        {ATTENDANCE_STATUSES.map(s => (
                                                            <SelectItem key={s.value} value={s.value}>
                                                                <span className="flex items-center gap-2">
                                                                    <div className={cn("w-2 h-2 rounded-full", s.color.split(' ')[0])} />
                                                                    {s.label} - <span className="capitalize">{s.value.replace('_', ' ')}</span>
                                                                </span>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </td>
                                        )
                                    })}
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={8} className="h-32 text-center text-slate-500">
                                    No employees found for the selected filters.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-500 justify-center p-2">
                <div className="font-semibold text-slate-700">Legend:</div>
                {ATTENDANCE_STATUSES.map(s => (
                    <div key={s.value} className="flex items-center gap-1.5">
                        <div className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold", s.color)}>
                            {s.label}
                        </div>
                        <span className="capitalize">{s.value.replace('_', ' ')}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}
