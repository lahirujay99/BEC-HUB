'use client'

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ArrowDownToLine, PackageMinus, Layers } from "lucide-react"

export type ReconciliationData = {
    inventory_id: string
    project_id: string
    item_name: string
    unit: string
    boq_node_id: string
    boq_code?: string
    boq_description: string
    boq_planned_qty: number
    boq_uom: string
    boq_revised_qty: number
    total_received: number
    total_consumed: number
    current_stock: number
    remaining_vs_boq: number
    consumption_pct: number
}

export function MaterialReconciliationCard({ data }: { data: ReconciliationData[] }) {
    if (!data || data.length === 0) return null

    return (
        <Card className="mt-8 shadow-sm border border-slate-200">
            <CardHeader className="bg-slate-50/50 pb-4 border-b">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
                            <Layers className="h-5 w-5 text-indigo-500" />
                            Material Reconciliation (BOQ vs Actual)
                        </CardTitle>
                        <p className="text-sm text-slate-500 mt-1">Tracks actual inventory consumption against the revised contract BOQ quantities.</p>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead className="font-semibold px-4">Material</TableHead>
                                <TableHead className="font-semibold text-right">BOQ Revised Qty</TableHead>
                                <TableHead className="font-semibold text-right">Total Received</TableHead>
                                <TableHead className="font-semibold text-right text-indigo-700">Total Consumed</TableHead>
                                <TableHead className="font-semibold text-right text-slate-700">Remaining vs BOQ</TableHead>
                                <TableHead className="font-semibold text-right pr-4">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.map((item) => {
                                const isOver = item.remaining_vs_boq < 0
                                const isWarning = item.consumption_pct >= 90 && item.consumption_pct <= 100

                                return (
                                    <TableRow key={item.inventory_id} className="hover:bg-slate-50/50">
                                        <TableCell className="px-4 py-3">
                                            <div className="font-medium text-slate-900">{item.item_name}</div>
                                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                                <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-mono text-[10px]">
                                                    {item.boq_code || 'N/A'}
                                                </span>
                                                <span className="truncate max-w-[200px]" title={item.boq_description}>
                                                    {item.boq_description}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right py-3 tabular-nums">
                                            {item.boq_revised_qty.toLocaleString(undefined, { maximumFractionDigits: 1 })} <span className="text-slate-400 text-xs">{item.boq_uom}</span>
                                        </TableCell>
                                        <TableCell className="text-right py-3 tabular-nums text-emerald-600">
                                            {item.total_received.toLocaleString(undefined, { maximumFractionDigits: 1 })} <span className="text-slate-400 text-xs">{item.unit}</span>
                                        </TableCell>
                                        <TableCell className="text-right py-3 tabular-nums font-medium text-indigo-700">
                                            {item.total_consumed.toLocaleString(undefined, { maximumFractionDigits: 1 })} <span className="text-slate-400 text-xs">{item.unit}</span>
                                        </TableCell>
                                        <TableCell className="text-right py-3">
                                            <div className={`tabular-nums font-semibold flex items-center justify-end gap-1 ${isOver ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-slate-700'}`}>
                                                {isOver ? <ArrowDownToLine className="h-3.5 w-3.5" /> : <PackageMinus className="h-3.5 w-3.5 text-slate-400" />}
                                                {Math.abs(item.remaining_vs_boq).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                                            </div>
                                            {isOver && <div className="text-[10px] text-red-500 font-medium">OVER CONSUMED</div>}
                                        </TableCell>
                                        <TableCell className="text-right pr-4 py-3">
                                            <Badge variant={isOver ? 'destructive' : isWarning ? 'secondary' : 'default'} className={
                                                isWarning ? 'bg-amber-100 text-amber-800 hover:bg-amber-100' :
                                                    !isOver ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100' : ''
                                            }>
                                                {item.consumption_pct}% used
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}
