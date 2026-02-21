'use client'

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, FileText, Eye } from "lucide-react"
import { format } from "date-fns"

export interface MINRecord {
    id: string
    min_number: string
    store_name: string | null
    issue_date: string
    vehicle_no: string | null
    grand_total: number | null
    status: string
    created_at: string
    min_line_items: { id: string }[]
    profiles: { full_name: string | null } | null
}

interface Props {
    data: MINRecord[]
    projectId: string
}

const statusConfig: Record<string, { label: string; className: string }> = {
    draft: { label: 'Draft', className: 'bg-slate-100 text-slate-600 border-slate-200' },
    received: { label: 'Received', className: 'bg-green-50 text-green-700 border-green-200' },
    verified: { label: 'Verified', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    disputed: { label: 'Disputed', className: 'bg-red-50 text-red-700 border-red-200' },
}

export function MinHistoryTable({ data, projectId }: Props) {
    const [search, setSearch] = useState("")
    const router = useRouter()

    const filtered = data.filter(min =>
        min.min_number.toLowerCase().includes(search.toLowerCase()) ||
        (min.store_name || '').toLowerCase().includes(search.toLowerCase())
    )

    const formatLKR = (amount: number | null) => {
        if (!amount) return '-'
        return `Rs. ${Number(amount).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`
    }

    return (
        <div className="space-y-4">
            {/* Search */}
            <div className="relative max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                <Input
                    placeholder="Search by MIN number or store..."
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Table */}
            <div className="rounded-md border bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50">
                            <TableHead>MIN Number</TableHead>
                            <TableHead>Issue Date</TableHead>
                            <TableHead>Store / Source</TableHead>
                            <TableHead>Vehicle</TableHead>
                            <TableHead className="text-center">Items</TableHead>
                            <TableHead className="text-right">Grand Total</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-center">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.length > 0 ? (
                            filtered.map((min) => {
                                const itemCount = min.min_line_items?.length ?? 0
                                const sCfg = statusConfig[min.status] || statusConfig.received

                                return (
                                    <TableRow key={min.id} className="cursor-pointer hover:bg-slate-50" onClick={() => router.push(`/dashboard/projects/${projectId}/inventory/mins/${min.id}`)}>
                                        <TableCell>
                                            <div className="font-mono font-semibold text-sm text-indigo-700">{min.min_number}</div>
                                            <div className="text-xs text-slate-400">{format(new Date(min.created_at), 'MMM d, yyyy')}</div>
                                        </TableCell>
                                        <TableCell className="text-sm text-slate-600">
                                            {format(new Date(min.issue_date), 'dd/MM/yyyy')}
                                        </TableCell>
                                        <TableCell className="text-sm text-slate-700 max-w-[200px] truncate">
                                            {min.store_name || '-'}
                                        </TableCell>
                                        <TableCell className="text-sm font-mono text-slate-600">
                                            {min.vehicle_no || '-'}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-full text-xs font-medium text-slate-600">
                                                <FileText className="h-3 w-3" /> {itemCount}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-semibold text-sm">
                                            {formatLKR(min.grand_total)}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={sCfg.className}>
                                                {sCfg.label}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/projects/${projectId}/inventory/mins/${min.id}`) }}>
                                                <Eye className="h-4 w-4 text-slate-500" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={8} className="h-32 text-center text-slate-500">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="bg-slate-50 p-3 rounded-full">
                                            <FileText className="h-6 w-6 text-slate-400" />
                                        </div>
                                        <p>No Material Issue Notes found.</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
