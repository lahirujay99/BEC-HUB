'use client'

import { useState, useEffect, useCallback } from 'react'
import { getAdvanceHistory, AdvanceQueryOptions } from '@/lib/actions/advance-queries'
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Search, Loader2, ChevronLeft, ChevronRight, FilterX } from "lucide-react"
import { format } from "date-fns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface AdvancesListProps {
    projects: { id: string, name: string }[]
    employees: { id: string, full_name: string | null }[]
    isExecutive?: boolean
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(amount)
}

export function AdvancesList({ projects, employees }: AdvancesListProps) {
    const [advances, setAdvances] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Pagination
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalCount, setTotalCount] = useState(0)

    // Filters
    const [searchTerm, setSearchTerm] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [projectId, setProjectId] = useState('all')
    const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'paid' | 'all'>('all')
    const [employeeId, setEmployeeId] = useState('all')

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
            setPage(1) // Reset to page 1 on new search
        }, 500)
        return () => clearTimeout(timer)
    }, [searchTerm])

    const fetchAdvances = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const options: AdvanceQueryOptions = {
                searchTerm: debouncedSearch,
                projectId,
                status,
                employeeId,
                page,
                pageSize: 15
            }

            const result = await getAdvanceHistory(options)

            if (result.success) {
                setAdvances(result.data)
                setTotalPages(result.totalPages)
                setTotalCount(result.count)
            } else {
                throw new Error(result.error)
            }
        } catch (err: any) {
            setError(err.message || 'Failed to load advances')
        } finally {
            setLoading(false)
        }
    }, [debouncedSearch, projectId, status, employeeId, page])

    useEffect(() => {
        fetchAdvances()
    }, [fetchAdvances])

    const resetFilters = () => {
        setSearchTerm('')
        setProjectId('all')
        setStatus('all')
        setEmployeeId('all')
        setPage(1)
    }

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'approved': return 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
            case 'pending': return 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200'
            case 'rejected': return 'bg-rose-100 text-rose-700 hover:bg-rose-100 border-rose-200'
            case 'paid': return 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200'
            default: return 'bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-200'
        }
    }

    return (
        <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            placeholder="Search notes..."
                            className="pl-9"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row flex-wrap gap-2 md:flex-nowrap">
                        <Select value={employeeId} onValueChange={(val) => { setEmployeeId(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Employee" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[300px]">
                                <SelectItem value="all">All Employees</SelectItem>
                                {employees.map(e => (
                                    <SelectItem key={e.id} value={e.id}>{e.full_name || "Unknown"}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={projectId} onValueChange={(val) => { setProjectId(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[160px]">
                                <SelectValue placeholder="Project" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Projects</SelectItem>
                                <SelectItem value="none">None / Office</SelectItem>
                                {projects.map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={status} onValueChange={(val: any) => { setStatus(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[120px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="paid">Paid</SelectItem>
                                <SelectItem value="rejected">Rejected</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters" className="text-slate-500 hover:text-indigo-600">
                            <FilterX className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Results Table */}
            {error && (
                <div className="p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-100 text-sm">
                    {error}
                </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50">
                        <TableRow>
                            <TableHead>Date Requested</TableHead>
                            <TableHead>Employee</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Project</TableHead>
                            <TableHead>Reason</TableHead>
                            <TableHead>Approver</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mx-auto" />
                                </TableCell>
                            </TableRow>
                        ) : advances.length > 0 ? (
                            advances.map((adv) => (
                                <TableRow key={adv.id}>
                                    <TableCell className="font-medium text-slate-700">
                                        {format(new Date(adv.created_at), 'MMM d, yyyy')}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-6 w-6">
                                                <AvatarFallback className="text-[10px] bg-indigo-100 text-indigo-700 font-bold">
                                                    {adv.employee?.full_name?.substring(0, 2).toUpperCase() || '??'}
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{adv.employee?.full_name || 'Unknown'}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-bold text-slate-800">
                                        {formatCurrency(adv.amount)}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={`capitalize ${getStatusStyle(adv.status)}`}>
                                            {adv.status || 'pending'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-slate-600">
                                        {adv.project?.name || <span className="text-slate-400 italic">None</span>}
                                    </TableCell>
                                    <TableCell className="text-xs text-slate-500 max-w-[200px] truncate">
                                        {adv.notes}
                                    </TableCell>
                                    <TableCell className="text-xs text-slate-500">
                                        {adv.approved_by_user?.full_name || '-'}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                                    No advance records match your filters.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                {/* Pagination Footer */}
                {!loading && totalPages > 1 && (
                    <div className="flex justify-between items-center p-4 border-t border-slate-100 bg-slate-50/50">
                        <div className="text-sm text-slate-500 font-medium">
                            Showing {advances.length} of {totalCount} records
                        </div>
                        <div className="flex items-center gap-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" /> Prev
                            </Button>
                            <span className="text-sm font-medium text-slate-600">
                                Page {page} of {totalPages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                            >
                                Next <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
