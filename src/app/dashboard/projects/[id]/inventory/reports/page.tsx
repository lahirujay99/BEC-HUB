'use client'

import { useState, useEffect } from "react"
import { getReconciliationReport } from "@/app/dashboard/projects/[id]/inventory/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { format, subDays } from "date-fns"
import { PrinterIcon, Loader2, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
    const [projectId, setProjectId] = useState<string>("")
    const [loading, setLoading] = useState(false)
    const [data, setData] = useState<any[]>([])

    // Default: Last 30 Days
    const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'))
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))

    useEffect(() => {
        params.then(p => {
            setProjectId(p.id)
            fetchReport(p.id)
        })
    }, [])

    async function fetchReport(id: string) {
        setLoading(true)
        const report = await getReconciliationReport(id, startDate, endDate)
        setData(report)
        setLoading(false)
    }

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

                <div className="flex items-center gap-2 bg-white p-2 rounded-md border shadow-sm">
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
                    <div className="w-px h-6 bg-slate-200 mx-2"></div>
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
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.map((row) => (
                            <TableRow key={row.id} className="print:border-b print:border-slate-300">
                                <TableCell className="font-mono text-xs">{row.item_code || '-'}</TableCell>
                                <TableCell>
                                    <div className="font-medium">{row.item_name}</div>
                                    <div className="text-xs text-slate-500">{row.unit}</div>
                                </TableCell>
                                <TableCell className="text-right text-slate-500">{row.openingStock}</TableCell>
                                <TableCell className="text-right">{row.received > 0 ? row.received : '-'}</TableCell>
                                <TableCell className="text-right">{row.consumed > 0 ? row.consumed : '-'}</TableCell>
                                <TableCell className="text-right">{row.adjusted > 0 ? row.adjusted : '-'}</TableCell>
                                <TableCell className="text-right font-bold bg-slate-50 print:bg-slate-100">
                                    {row.closingStock}
                                </TableCell>
                            </TableRow>
                        ))}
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
