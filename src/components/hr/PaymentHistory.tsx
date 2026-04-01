'use client'

import { useState, useEffect, useCallback } from 'react'
import { getPaymentHistory, PaymentQueryOptions } from '@/lib/actions/payment-queries'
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
import { PaymentSummaryCard } from "@/components/hr/PaymentSummaryCard"

interface PaymentHistoryProps {
    projects: { id: string, name: string }[]
    employees: { id: string, full_name: string | null }[]
    isExecutive?: boolean
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(amount)
}

export function PaymentHistory({ projects, employees }: PaymentHistoryProps) {
    const [payments, setPayments] = useState<any[]>([])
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
    const [paymentType, setPaymentType] = useState('all')
    const [employeeId, setEmployeeId] = useState('all')

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
            setPage(1) // Reset to page 1 on new search
        }, 500)
        return () => clearTimeout(timer)
    }, [searchTerm])

    const fetchPayments = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const options: PaymentQueryOptions = {
                searchTerm: debouncedSearch,
                projectId,
                paymentType,
                employeeId,
                page,
                pageSize: 15
            }

            const result = await getPaymentHistory(options)

            if (result.success) {
                setPayments(result.data)
                setTotalPages(result.totalPages)
                setTotalCount(result.count)
            } else {
                throw new Error(result.error)
            }
        } catch (err: any) {
            setError(err.message || 'Failed to load payment history')
        } finally {
            setLoading(false)
        }
    }, [debouncedSearch, projectId, paymentType, employeeId, page])

    useEffect(() => {
        fetchPayments()
    }, [fetchPayments])

    const resetFilters = () => {
        setSearchTerm('')
        setProjectId('all')
        setPaymentType('all')
        setEmployeeId('all')
        setPage(1)
    }

    return (
        <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            placeholder="Search notes or reference no..."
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

                        <Select value={paymentType} onValueChange={(val) => { setPaymentType(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[140px]">
                                <SelectValue placeholder="Payment Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="salary">Salary</SelectItem>
                                <SelectItem value="bonus">Bonus</SelectItem>
                                <SelectItem value="overtime">Overtime</SelectItem>
                                <SelectItem value="reimbursement">Reimbursement</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters" className="text-slate-500 hover:text-primary">
                            <FilterX className="h-4 w-4" />
                        </Button>
                    </div>
                </div >
            </div >

            {/* Employee Payment Summary (Only shows when a specific employee is selected) */}
            {
                employeeId !== 'all' && (
                    <div className="mb-6">
                        <PaymentSummaryCard
                            employeeId={employeeId}
                            employeeName={employees.find(e => e.id === employeeId)?.full_name || 'Selected Employee'}
                        />
                    </div>
                )
            }

            {/* Results Table */}
            {
                error && (
                    <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 text-sm">
                        {error}
                    </div>
                )
            }

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50">
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Employee</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Type & Method</TableHead>
                            <TableHead>Project</TableHead>
                            <TableHead>Recorded By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center">
                                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                                </TableCell>
                            </TableRow>
                        ) : payments.length > 0 ? (
                            payments.map((payment) => (
                                <TableRow key={payment.id}>
                                    <TableCell className="font-medium text-slate-700">
                                        {format(new Date(payment.payment_date), 'MMM d, yyyy')}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-6 w-6">
                                                <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                                                    {payment.employee?.full_name?.substring(0, 2).toUpperCase() || '??'}
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{payment.employee?.full_name || 'Unknown'}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-bold text-slate-800">
                                        {formatCurrency(payment.amount)}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-1">
                                            <Badge variant="outline" className="w-fit bg-slate-50 text-xs capitalize">
                                                {payment.payment_type}
                                            </Badge>
                                            <span className="text-xs text-slate-500 capitalize">{payment.payment_method.replace('_', ' ')}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm text-slate-600">
                                        {payment.project?.name || <span className="text-slate-400 italic">None</span>}
                                    </TableCell>
                                    <TableCell className="text-xs text-slate-500">
                                        {payment.recorded_by_user?.full_name || 'System'}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                                    No payment records match your filters.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                {/* Pagination Footer */}
                {!loading && totalPages > 1 && (
                    <div className="flex justify-between items-center p-4 border-t border-slate-100 bg-slate-50/50">
                        <div className="text-sm text-slate-500 font-medium">
                            Showing {payments.length} of {totalCount} records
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
        </div >
    )
}
