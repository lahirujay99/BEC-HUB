'use client'

import { useState, useCallback, useEffect } from "react"
import { getLeaveRequests, processLeaveRequest, LeaveQueryOptions } from "@/lib/actions/leave-management"
import { LeaveRequestDialog } from "@/components/hr/LeaveRequestDialog"
import { LeaveBalanceCard } from "@/components/hr/LeaveBalanceCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { CheckCircle2, XCircle, Clock, FilterX, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"

interface LeaveApprovalListProps {
    employees: any[]
    leaveTypes: any[]
    isExecutive?: boolean
}

const STATUS_CONFIG: Record<string, { label: string, color: string, icon: any }> = {
    pending: { label: 'Pending', color: 'bg-amber-100 text-amber-800 border-amber-200', icon: Clock },
    approved: { label: 'Approved', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: CheckCircle2 },
    rejected: { label: 'Rejected', color: 'bg-rose-100 text-rose-800 border-rose-200', icon: XCircle },
    cancelled: { label: 'Cancelled', color: 'bg-slate-100 text-slate-800 border-slate-200', icon: XCircle }
}

export function LeaveApprovalList({ employees, leaveTypes, isExecutive }: LeaveApprovalListProps) {
    const [requests, setRequests] = useState<any[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Filters
    const [status, setStatus] = useState<string>('all')
    const [employeeId, setEmployeeId] = useState<string>('all')
    const [page, setPage] = useState(1)
    const limit = 10

    // Processing state
    const [processingId, setProcessingId] = useState<string | null>(null)
    const [actionDialog, setActionDialog] = useState<{ open: boolean, id: string | null, action: 'approve' | 'reject' | null }>({
        open: false,
        id: null,
        action: null
    })

    const fetchRequests = useCallback(async () => {
        setLoading(true)
        setError(null)

        const options: LeaveQueryOptions = {
            status: status === 'all' ? undefined : status,
            employeeId: employeeId === 'all' ? undefined : employeeId,
            page,
            limit
        }

        const result = await getLeaveRequests(options)

        if (result.success) {
            setRequests(result.requests || [])
            setTotal(result.total || 0)
        } else {
            setError(result.error)
            toast.error("Failed to load leave requests")
        }

        setLoading(false)
    }, [status, employeeId, page])

    useEffect(() => {
        fetchRequests()
    }, [fetchRequests])

    const totalPages = Math.ceil(total / limit)

    const resetFilters = () => {
        setStatus('all')
        setEmployeeId('all')
        setPage(1)
    }

    const handleActionSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!actionDialog.id || !actionDialog.action) return

        setProcessingId(actionDialog.id)

        const formData = new FormData(e.currentTarget)
        const notes = formData.get('notes') as string

        const result = await processLeaveRequest(actionDialog.id, actionDialog.action, notes)

        if (result.success) {
            toast.success(result.message)
            fetchRequests()
            setActionDialog({ open: false, id: null, action: null })
        } else {
            toast.error(result.message)
        }
        setProcessingId(null)
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-slate-800">Leave Requests</h3>
                {!isExecutive && <LeaveRequestDialog employees={employees} leaveTypes={leaveTypes} />}
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                        <Select value={employeeId} onValueChange={(val) => { setEmployeeId(val); setPage(1) }}>
                            <SelectTrigger>
                                <SelectValue placeholder="All Employees" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[300px]">
                                <SelectItem value="all">All Employees</SelectItem>
                                {employees.map((emp) => (
                                    <SelectItem key={emp.id} value={emp.id}>{emp.full_name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="w-full sm:w-[200px]">
                        <Select value={status} onValueChange={(val) => { setStatus(val); setPage(1) }}>
                            <SelectTrigger>
                                <SelectValue placeholder="All Statuses" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="rejected">Rejected</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters" className="text-slate-500 hover:text-indigo-600">
                            <FilterX className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Employee Leave Balance Summary (shows when a specific employee is selected) */}
            {employeeId !== 'all' && (
                <div className="mb-6">
                    <LeaveBalanceCard
                        employeeId={employeeId}
                        employeeName={employees.find(e => e.id === employeeId)?.full_name || 'Selected Employee'}
                    />
                </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 hover:bg-slate-50">
                            <TableHead className="w-[200px]">Employee</TableHead>
                            <TableHead>Leave Type</TableHead>
                            <TableHead>Duration</TableHead>
                            <TableHead>Dates</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mx-auto" />
                                </TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center text-rose-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : requests.length > 0 ? (
                            requests.map((req) => {
                                const StatusIcon = STATUS_CONFIG[req.status]?.icon || Clock
                                return (
                                    <TableRow key={req.id}>
                                        <TableCell>
                                            <div className="font-medium text-slate-900">{req.employee?.full_name}</div>
                                            <div className="text-xs text-slate-500 capitalize">{req.employee?.role}</div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: req.leave_type?.color || '#ccc' }} />
                                                <span className="font-medium text-slate-700">{req.leave_type?.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-medium">{req.total_days}</span> {req.total_days === 1 ? 'day' : 'days'}
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">
                                                {format(new Date(req.start_date), 'MMM d, yyyy')}
                                                {req.start_date !== req.end_date && (
                                                    <span className="text-slate-500"> to {format(new Date(req.end_date), 'MMM d, yyyy')}</span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={`gap-1 ${STATUS_CONFIG[req.status]?.color}`}>
                                                <StatusIcon className="h-3 w-3" />
                                                {STATUS_CONFIG[req.status]?.label || req.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {req.status === 'pending' ? (
                                                !isExecutive ? (
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                                            onClick={() => setActionDialog({ open: true, id: req.id, action: 'reject' })}
                                                            disabled={processingId === req.id}
                                                        >
                                                            Reject
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                                                            onClick={() => setActionDialog({ open: true, id: req.id, action: 'approve' })}
                                                            disabled={processingId === req.id}
                                                        >
                                                            Approve
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400 italic">Pending Approval</span>
                                                )
                                            ) : (
                                                <span className="text-xs text-slate-400">
                                                    Processed by {req.approver?.full_name?.split(' ')[0] || 'Admin'}
                                                </span>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center text-slate-500">
                                    No leave requests found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50">
                        <div className="text-sm text-slate-500">
                            Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to <span className="font-medium">{Math.min(page * limit, total)}</span> of <span className="font-medium">{total}</span> results
                        </div>
                        <div className="flex space-x-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Action Dialog (Approve/Reject) */}
            <Dialog open={actionDialog.open} onOpenChange={(open) => !processingId && setActionDialog(prev => ({ ...prev, open }))}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {actionDialog.action === 'approve' ? 'Approve' : 'Reject'} Leave Request
                        </DialogTitle>
                        <DialogDescription>
                            Are you sure you want to {actionDialog.action} this request?
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleActionSubmit} className="space-y-4 pt-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Notes (Optional)</label>
                            <Textarea name="notes" placeholder={`Reason for ${actionDialog.action === 'approve' ? 'approval' : 'rejection'}...`} />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setActionDialog({ open: false, id: null, action: null })} disabled={processingId !== null}>
                                Cancel
                            </Button>
                            <Button type="submit" className={actionDialog.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'} disabled={processingId !== null}>
                                {processingId ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Confirm {actionDialog.action === 'approve' ? 'Approval' : 'Rejection'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
