'use client'

import { useState, useEffect, useCallback } from "react"
import { getReconciliationReport } from "@/app/dashboard/projects/[id]/inventory/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { format, subDays } from "date-fns"
import { PrinterIcon, Loader2, ArrowLeft } from "lucide-react"
import Link from "next/link"

interface ReportRow {
    id: string
    item_code?: string
    item_name: string
    unit: string
    category?: string
    openingStock: number
    received: number
    consumed: number
    adjusted: number
    closingStock: number
    openingValue: number
    receivedValue: number
    consumedValue: number
    closingValue: number
}

export default function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
    const [projectId, setProjectId] = useState<string>("")
    const [loading, setLoading] = useState(false)
    const [data, setData] = useState<ReportRow[]>([])
    const [showValues, setShowValues] = useState(false)

    // Default: Last 30 Days
    const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'))
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))

    const fetchReport = useCallback(async (id: string) => {
        setLoading(true)
        const report = await getReconciliationReport(id, startDate, endDate)
        setData(report)
        setLoading(false)
    }, [startDate, endDate])

    useEffect(() => {
        params.then(p => {
            setProjectId(p.id)
            fetchReport(p.id)
        })
    }, [params, fetchReport])

    const formatLKR = (amount: number) => {
        if (!amount) return '-'
        return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    }

    // Grand Totals
    const totals = data.reduce((acc, row) => ({
        openingStock: acc.openingStock + (row.openingStock || 0),
        received: acc.received + (row.received || 0),
        consumed: acc.consumed + (row.consumed || 0),
        adjusted: acc.adjusted + (row.adjusted || 0),
        closingStock: acc.closingStock + (row.closingStock || 0),
        openingValue: acc.openingValue + (row.openingValue || 0),
        receivedValue: acc.receivedValue + (row.receivedValue || 0),
        consumedValue: acc.consumedValue + (row.consumedValue || 0),
        closingValue: acc.closingValue + (row.closingValue || 0),
    }), { openingStock: 0, received: 0, consumed: 0, adjusted: 0, closingStock: 0, openingValue: 0, receivedValue: 0, consumedValue: 0, closingValue: 0 })

    return (
        <div className="space-y-6 pb-20 print:p-0 print:space-y-0">

            {/* No Print Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href={`/dashboard/projects/${projectId}/inventory`}>
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Stock Reconciliation</h2>
                        <p className="text-slate-500">Audit report for Waterboard checks.</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 bg-white p-2 rounded-md border shadow-sm flex-wrap">
                    <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-[140px]"
                    />
                    <span className="text-slate-400">to</span>
                    <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-[140px]"
                    />
                    <Button onClick={() => fetchReport(projectId)} disabled={loading}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate"}
                    </Button>
                    <div className="w-px h-6 bg-slate-200 mx-1"></div>
                    <Button variant={showValues ? "secondary" : "outline"} size="sm" onClick={() => setShowValues(!showValues)}>
                        {showValues ? "Hide Values" : "Show Values (Rs.)"}
                    </Button>
                    <Button variant="outline" onClick={() => window.print()}>
                        <PrinterIcon className="mr-2 h-4 w-4" /> Print
                    </Button>
                </div>
            </div>

            {/* Print Header (Visible only on print) */}
            <div className="hidden print:block mb-8">
                <h1 className="text-2xl font-bold text-center uppercase tracking-widest border-b-2 border-black pb-2 mb-4">
                    Stock Reconciliation Report
                </h1>
                <div className="flex justify-between text-sm font-medium">
                    <div>Project ID: {projectId.split('-')[0]}</div>
                    <div>Period: {format(new Date(startDate), 'MMM dd, yyyy')} - {format(new Date(endDate), 'MMM dd, yyyy')}</div>
                </div>
            </div>

            {/* Report Table */}
            <div className="border rounded-md bg-white print:border-2 print:border-black">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 print:bg-slate-100 print:text-black">
                            <TableHead className="w-[100px]">Item Code</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Opening</TableHead>
                            <TableHead className="text-right text-green-600 print:text-black">Received (+)</TableHead>
                            <TableHead className="text-right text-red-600 print:text-black">Consumed (-)</TableHead>
                            <TableHead className="text-right text-orange-600 print:text-black">Adjusted (-)</TableHead>
                            <TableHead className="text-right font-bold bg-slate-100 print:bg-slate-200 text-black">Closing</TableHead>
                            {showValues && (
                                <>
                                    <TableHead className="text-right text-slate-500 border-l">Open Val.</TableHead>
                                    <TableHead className="text-right text-green-600">Recv Val.</TableHead>
                                    <TableHead className="text-right text-red-600">Cons Val.</TableHead>
                                    <TableHead className="text-right font-bold bg-slate-100">Close Val.</TableHead>
                                </>
                            )}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.map((row) => (
                            <TableRow key={row.id} className="print:border-b print:border-slate-300">
                                <TableCell className="font-mono text-xs">{row.item_code || '-'}</TableCell>
                                <TableCell>
                                    <div className="font-medium">{row.item_name}</div>
                                    <div className="text-xs text-slate-500">{row.unit}{row.category ? ` • ${row.category}` : ''}</div>
                                </TableCell>
                                <TableCell className="text-right text-slate-500">{row.openingStock}</TableCell>
                                <TableCell className="text-right">{row.received > 0 ? row.received : '-'}</TableCell>
                                <TableCell className="text-right">{row.consumed > 0 ? row.consumed : '-'}</TableCell>
                                <TableCell className="text-right">{row.adjusted > 0 ? row.adjusted : '-'}</TableCell>
                                <TableCell className="text-right font-bold bg-slate-50 print:bg-slate-100">
                                    {row.closingStock}
                                </TableCell>
                                {showValues && (
                                    <>
                                        <TableCell className="text-right text-xs font-mono text-slate-400 border-l">{formatLKR(row.openingValue)}</TableCell>
                                        <TableCell className="text-right text-xs font-mono">{formatLKR(row.receivedValue)}</TableCell>
                                        <TableCell className="text-right text-xs font-mono">{formatLKR(row.consumedValue)}</TableCell>
                                        <TableCell className="text-right text-xs font-mono font-bold bg-slate-50">{formatLKR(row.closingValue)}</TableCell>
                                    </>
                                )}
                            </TableRow>
                        ))}

                        {/* Grand Total Row */}
                        {data.length > 0 && (
                            <TableRow className="bg-slate-100 border-t-2 border-slate-300 font-bold print:bg-slate-200">
                                <TableCell colSpan={2} className="text-right uppercase text-sm tracking-wider">Grand Total</TableCell>
                                <TableCell className="text-right">{totals.openingStock}</TableCell>
                                <TableCell className="text-right">{totals.received}</TableCell>
                                <TableCell className="text-right">{totals.consumed}</TableCell>
                                <TableCell className="text-right">{totals.adjusted}</TableCell>
                                <TableCell className="text-right bg-slate-200 text-lg">{totals.closingStock}</TableCell>
                                {showValues && (
                                    <>
                                        <TableCell className="text-right text-xs font-mono border-l">{formatLKR(totals.openingValue)}</TableCell>
                                        <TableCell className="text-right text-xs font-mono">{formatLKR(totals.receivedValue)}</TableCell>
                                        <TableCell className="text-right text-xs font-mono">{formatLKR(totals.consumedValue)}</TableCell>
                                        <TableCell className="text-right text-sm font-mono bg-slate-200">{formatLKR(totals.closingValue)}</TableCell>
                                    </>
                                )}
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Print Footer */}
            <div className="hidden print:flex justify-between mt-20 text-sm">
                <div className="border-t border-black w-[200px] pt-2 text-center">Prepared By (Storekeeper)</div>
                <div className="border-t border-black w-[200px] pt-2 text-center">Checked By (Engineer)</div>
                <div className="border-t border-black w-[200px] pt-2 text-center">Project Manager</div>
            </div>
        </div>
    )
}
