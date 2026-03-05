'use client'

import { useState, useCallback, useEffect } from "react"
import { getAuditLogs, AuditLogOptions } from "@/lib/actions/audit-logs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileClock, Loader2, Calendar as CalendarIcon, FilterX, Eye } from "lucide-react"

// Types
type Profile = { id: string, full_name: string, email: string }
type AuditLog = {
    id: string
    performed_by: string
    action: string
    entity_type: string
    entity_id: string
    changes: any
    ip_address: string
    user_agent: string
    created_at: string
    profiles?: Profile
}

export function AuditLogViewer() {
    const [logs, setLogs] = useState<AuditLog[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Pagination
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalCount, setTotalCount] = useState(0)
    const limit = 20

    // Filters
    const [entityType, setEntityType] = useState("all")
    const [actionType, setActionType] = useState("all")
    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate] = useState("")

    const [viewChanges, setViewChanges] = useState<AuditLog | null>(null)

    const fetchLogs = useCallback(async () => {
        setLoading(true)
        setError(null)

        const options: AuditLogOptions = {
            page,
            limit,
            entityType: entityType !== "all" ? entityType : undefined,
            action: actionType !== "all" ? actionType : undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined
        }

        const result = await getAuditLogs(options)
        if (result.success && result.logs) {
            setLogs(result.logs as any)
            setTotalPages(result.totalPages || 1)
            setTotalCount(result.totalCount || 0)
        } else {
            setError(result.message || "Failed to load audit logs")
        }
        setLoading(false)
    }, [page, limit, entityType, actionType, startDate, endDate])

    useEffect(() => {
        fetchLogs()
    }, [fetchLogs])

    const resetFilters = () => {
        setEntityType("all")
        setActionType("all")
        setStartDate("")
        setEndDate("")
        setPage(1)
    }

    const getActionBadge = (action: string) => {
        switch (action.toUpperCase()) {
            case 'CREATE': return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">{action}</Badge>
            case 'UPDATE': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">{action}</Badge>
            case 'DELETE': return <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200">{action}</Badge>
            case 'LOGIN': return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">{action}</Badge>
            default: return <Badge variant="secondary">{action}</Badge>
        }
    }

    return (
        <section className="glass-card-solid rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 bg-white px-6 py-5">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-indigo-50 rounded-lg">
                        <FileClock className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">System Audit Log</h2>
                        <p className="text-sm text-slate-500">Track administrative and sensitive actions across the system.</p>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 flex-wrap items-end bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="space-y-1.5 flex-1 min-w-[150px]">
                        <label className="text-xs font-semibold text-slate-600">Entity Type</label>
                        <Select value={entityType} onValueChange={(val) => { setEntityType(val); setPage(1); }}>
                            <SelectTrigger className="bg-white">
                                <SelectValue placeholder="All Entities" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Entities</SelectItem>
                                <SelectItem value="profile">Profiles (Users)</SelectItem>
                                <SelectItem value="project">Projects</SelectItem>
                                <SelectItem value="department">Departments</SelectItem>
                                <SelectItem value="designation">Designations</SelectItem>
                                <SelectItem value="leave_type">Leave Types</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-[150px]">
                        <label className="text-xs font-semibold text-slate-600">Action Type</label>
                        <Select value={actionType} onValueChange={(val) => { setActionType(val); setPage(1); }}>
                            <SelectTrigger className="bg-white">
                                <SelectValue placeholder="All Actions" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Actions</SelectItem>
                                <SelectItem value="CREATE">Create</SelectItem>
                                <SelectItem value="UPDATE">Update</SelectItem>
                                <SelectItem value="DELETE">Delete</SelectItem>
                                <SelectItem value="LOGIN">Login / Auth</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5 w-full sm:w-auto">
                        <label className="text-xs font-semibold text-slate-600">From Date</label>
                        <Input
                            type="date"
                            className="bg-white"
                            value={startDate}
                            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                        />
                    </div>

                    <div className="space-y-1.5 w-full sm:w-auto">
                        <label className="text-xs font-semibold text-slate-600">To Date</label>
                        <Input
                            type="date"
                            className="bg-white"
                            value={endDate}
                            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                        />
                    </div>

                    <Button variant="outline" onClick={resetFilters} className="bg-white text-slate-600 h-10 w-full sm:w-auto" title="Clear Filters">
                        <FilterX className="h-4 w-4 mr-2" /> Reset
                    </Button>
                </div>
            </div>

            <div className="bg-slate-50 p-6">
                {error && (
                    <div className="mb-4 p-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
                        {error}
                    </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                    <div className="hidden md:block overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow>
                                    <TableHead className="whitespace-nowrap">Timestamp</TableHead>
                                    <TableHead className="whitespace-nowrap">User</TableHead>
                                    <TableHead className="whitespace-nowrap">Action</TableHead>
                                    <TableHead className="whitespace-nowrap">Entity</TableHead>
                                    <TableHead className="whitespace-nowrap">Entity ID</TableHead>
                                    <TableHead className="text-right whitespace-nowrap">Details</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-32 text-center">
                                            <Loader2 className="h-6 w-6 animate-spin text-indigo-500 mx-auto" />
                                            <p className="text-sm text-slate-500 mt-2">Loading audit logs...</p>
                                        </TableCell>
                                    </TableRow>
                                ) : logs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center p-8 text-slate-500">
                                            No audit logs found matching the filters.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    logs.map((log) => (
                                        <TableRow key={log.id} className="hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="text-sm text-slate-600 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                                                    {new Date(log.created_at).toLocaleString(undefined, {
                                                        year: 'numeric', month: 'short', day: 'numeric',
                                                        hour: '2-digit', minute: '2-digit'
                                                    })}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium text-slate-900">
                                                    {log.profiles?.full_name || 'System / Unknown'}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {log.profiles?.email || ''}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {getActionBadge(log.action)}
                                            </TableCell>
                                            <TableCell className="font-medium text-slate-700">
                                                {log.entity_type}
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-mono text-xs text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                                    {log.entity_id ? `${log.entity_id.substring(0, 8)}...` : '-'}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 text-slate-500 hover:text-indigo-600"
                                                    disabled={!log.changes}
                                                    onClick={() => setViewChanges(log)}
                                                >
                                                    <Eye className="h-4 w-4 mr-1.5" /> View
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Mobile Card Layout */}
                    <div className="md:hidden flex flex-col p-4 bg-slate-50 gap-3">
                        {loading ? (
                            <div className="py-8 text-center flex flex-col items-center">
                                <Loader2 className="h-6 w-6 animate-spin text-indigo-500 mb-2" />
                                <p className="text-sm text-slate-500">Loading audit logs...</p>
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="text-center p-8 text-slate-500 bg-white rounded-xl border border-slate-200 shadow-sm">
                                No audit logs found matching the filters.
                            </div>
                        ) : (
                            logs.map(log => (
                                <div key={log.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3">
                                    <div className="flex justify-between items-start gap-2">
                                        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium bg-slate-100 px-2 py-1 rounded-md">
                                            <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                                            {new Date(log.created_at).toLocaleString(undefined, {
                                                year: 'numeric', month: 'short', day: 'numeric',
                                                hour: '2-digit', minute: '2-digit'
                                            })}
                                        </div>
                                        {getActionBadge(log.action)}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm mt-1">
                                        <div>
                                            <div className="text-xs text-slate-400 font-medium mb-0.5">User</div>
                                            <div className="font-medium text-slate-900 truncate">{log.profiles?.full_name || 'System / Unknown'}</div>
                                            <div className="text-xs text-slate-500 truncate mt-0.5">{log.profiles?.email || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-400 font-medium mb-0.5">Entity</div>
                                            <div className="font-medium text-slate-700 truncate">{log.entity_type}</div>
                                            <div className="font-mono text-xs text-slate-500 mt-0.5 truncate">{log.entity_id ? log.entity_id.substring(0, 8) + '...' : '-'}</div>
                                        </div>
                                    </div>
                                    <div className="pt-2.5 border-t border-slate-100 flex justify-end">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 text-slate-500 hover:text-indigo-600 w-full bg-slate-50/50"
                                            disabled={!log.changes}
                                            onClick={() => setViewChanges(log)}
                                        >
                                            <Eye className="h-4 w-4 mr-1.5" /> View Details
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Pagination Footer */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50">
                            <div className="text-sm text-slate-500">
                                Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to <span className="font-medium">{Math.min(page * limit, totalCount)}</span> of <span className="font-medium">{totalCount}</span> logs
                            </div>
                            <div className="flex space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1 || loading}
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages || loading}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* View Changes Dialog */}
            <Dialog open={!!viewChanges} onOpenChange={(open) => !open && setViewChanges(null)}>
                <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Audit Log Details</DialogTitle>
                    </DialogHeader>

                    {viewChanges && (
                        <div className="mt-4 space-y-4 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                                <div>
                                    <div className="text-xs font-medium text-slate-500 mb-1">Action</div>
                                    <div className="text-sm font-semibold">{getActionBadge(viewChanges.action)}</div>
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-500 mb-1">Timestamp</div>
                                    <div className="text-sm font-semibold">{new Date(viewChanges.created_at).toLocaleString()}</div>
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-500 mb-1">Entity</div>
                                    <div className="text-sm font-semibold">{viewChanges.entity_type} <span className="font-mono font-normal text-xs ml-1 text-slate-400">({viewChanges.entity_id})</span></div>
                                </div>
                                <div>
                                    <div className="text-xs font-medium text-slate-500 mb-1">Performed By</div>
                                    <div className="text-sm font-semibold">{viewChanges.profiles?.full_name || 'Unknown'}</div>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-bold text-slate-800 mb-2">Change Payload</h4>
                                <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto text-sm text-slate-300 font-mono leading-relaxed border border-slate-700">
                                    <pre>{JSON.stringify(viewChanges.changes, null, 2)}</pre>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </section>
    )
}
