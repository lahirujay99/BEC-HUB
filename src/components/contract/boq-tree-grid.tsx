"use client"

import { useMemo, useState } from "react"
import { BOQNodeView } from "@/lib/actions/boq-queries"
import {
    flexRender,
    getCoreRowModel,
    getExpandedRowModel,
    useReactTable,
    ColumnDef,
} from "@tanstack/react-table"
import { ChevronRight, ChevronDown, PackageOpen } from "lucide-react"
import Link from "next/link"

const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount)
}

const formatQty = (qty: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(qty)
}

export function BOQTreeGrid({
    data,
    projectId
}: {
    data: BOQNodeView[];
    projectId: string
}) {
    const [expanded, setExpanded] = useState({})

    // Convert flat parent-child ordered list to a tree structure required by TanStack React Table
    // Since we sorted by ltree path (e.g., A, A.B, A.C, A.C.D), we can build the tree sequentially.
    const treeData = useMemo(() => {
        const rootNodes: (BOQNodeView & { subRows?: any[] })[] = []
        const nodeMap: Record<string, any> = {}

        data.forEach(node => {
            const parentPath = node.path.includes('.') ? node.path.substring(0, node.path.lastIndexOf('.')) : null

            const treeNode = { ...node, subRows: [] }
            nodeMap[node.path] = treeNode

            if (parentPath && nodeMap[parentPath]) {
                // Child node
                nodeMap[parentPath].subRows.push(treeNode)
            } else {
                // Root node
                rootNodes.push(treeNode)
            }
        })

        return rootNodes
    }, [data])

    const summary = useMemo(() => {
        let baseTotal = 0
        let revisedTotal = 0
        let certifiedTotal = 0
        data.forEach(node => {
            if (node.is_leaf) {
                baseTotal += (node.baseline_qty * node.baseline_rate_lkr)
                revisedTotal += node.revised_amount
                certifiedTotal += (node.total_certified_qty * node.effective_rate)
            }
        })
        return { baseTotal, revisedTotal, certifiedTotal }
    }, [data])

    const columns: ColumnDef<BOQNodeView & { subRows?: any[] }>[] = [
        {
            accessorKey: "description",
            header: "Description",
            cell: ({ row, getValue }) => {
                const paddingLeft = row.depth * 1.5
                const isHeader = !row.original.is_leaf

                return (
                    <div style={{ paddingLeft: `${paddingLeft}rem` }} className="flex items-start gap-2 max-w-xl">
                        {row.getCanExpand() ? (
                            <button
                                {...{
                                    onClick: row.getToggleExpandedHandler(),
                                    style: { cursor: 'pointer' },
                                    className: "mt-1 text-slate-400 hover:text-slate-700 focus:outline-none flex-shrink-0"
                                }}
                            >
                                {row.getIsExpanded() ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        ) : (
                            <div className="w-[14px] flex-shrink-0"></div>
                        )}
                        <div>
                            <span className={`text-sm ${isHeader ? 'font-bold text-slate-800' : 'text-slate-600'}`}>
                                {getValue<string>()}
                            </span>
                            {row.original.cesmm3_code && (
                                <span className="block text-xs font-mono text-slate-400 mt-0.5">
                                    {row.original.cesmm3_code}
                                </span>
                            )}
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: "uom",
            header: "Unit",
            cell: ({ row }) => <span className="text-xs text-slate-500">{row.original.uom}</span>,
        },
        {
            accessorKey: "baseline_qty",
            header: () => <div className="text-right">Base Qty</div>,
            cell: ({ row }) => (
                <div className="text-right font-medium text-slate-700 text-sm">
                    {!row.original.is_leaf ? "" : formatQty(row.original.baseline_qty)}
                </div>
            ),
        },
        {
            accessorKey: "effective_rate",
            header: () => <div className="text-right">Rate (LKR)</div>,
            cell: ({ row }) => (
                <div className="text-right text-slate-600 text-sm">
                    {!row.original.is_leaf ? "" : formatLKR(row.original.effective_rate)}
                </div>
            ),
        },
        {
            accessorKey: "revised_qty",
            header: () => <div className="text-right text-indigo-700">Rev. Qty</div>,
            cell: ({ row }) => {
                if (!row.original.is_leaf) return null;
                const delta = row.original.approved_qty_delta
                return (
                    <div className="text-right text-sm">
                        <span className="font-semibold text-indigo-700">{formatQty(row.original.revised_qty)}</span>
                        {delta !== 0 && (
                            <span className={`block text-[10px] uppercase font-bold ${delta > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {delta > 0 ? '+' : ''}{formatQty(delta)}
                            </span>
                        )}
                    </div>
                )
            },
        },
        {
            accessorKey: "revised_amount",
            header: () => <div className="text-right font-semibold">Amount (LKR)</div>,
            cell: ({ row }) => (
                <div className="text-right font-semibold text-slate-800 text-sm">
                    {!row.original.is_leaf ? "" : formatLKR(row.original.revised_amount)}
                </div>
            ),
        },
        {
            accessorKey: "total_certified_qty",
            header: () => <div className="text-right text-emerald-600">Certified</div>,
            cell: ({ row }) => {
                if (!row.original.is_leaf) return null;
                const certified = row.original.total_certified_qty
                const percent = (certified / row.original.revised_qty) * 100 || 0
                return (
                    <div className="text-right text-sm">
                        <span className="font-semibold text-emerald-600">{formatQty(certified)}</span>
                        <span className="block text-xs text-slate-400">{percent.toFixed(1)}%</span>
                    </div>
                )
            },
        },
    ]

    const table = useReactTable({
        data: treeData,
        columns,
        state: {
            expanded,
        },
        onExpandedChange: setExpanded,
        getSubRows: row => row.subRows,
        getCoreRowModel: getCoreRowModel(),
        getExpandedRowModel: getExpandedRowModel(),
        // Expand top level by default
        initialState: {
            expanded: true,
        }
    })

    // If there's no data, suggest importing
    if (data.length === 0) {
        return (
            <div className="p-12 text-center bg-white rounded-xl border border-dashed border-slate-300">
                <PackageOpen className="mx-auto h-12 w-12 text-slate-300" />
                <h3 className="mt-4 font-semibold text-lg text-slate-800">No BOQ Baseline Found</h3>
                <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                    This project does not have a Bill of Quantities set up. Import the BOQ to start the contract billing engine.
                </p>
                <div className="mt-6">
                    <Link
                        href={`/dashboard/projects/${projectId}/contract/import`}
                        className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 focus:outline-none"
                    >
                        Import BOQ Data
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
                    <p className="text-sm text-slate-500 font-medium mb-1">Base BOQ Value</p>
                    <p className="text-xl font-bold text-slate-800">LKR {formatLKR(summary.baseTotal)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-indigo-100 shadow-sm bg-indigo-50/30 flex flex-col justify-center">
                    <p className="text-sm text-indigo-600 font-medium mb-1">Revised BOQ Value</p>
                    <p className="text-xl font-bold text-indigo-900">LKR {formatLKR(summary.revisedTotal)}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm bg-emerald-50/30 flex flex-col justify-center">
                    <p className="text-sm text-emerald-600 font-medium mb-1">Total Certified</p>
                    <p className="text-xl font-bold text-emerald-700">LKR {formatLKR(summary.certifiedTotal)}</p>
                    <p className="text-xs text-emerald-500 mt-1">{(summary.certifiedTotal / summary.revisedTotal * 100 || 0).toFixed(1)}% of Revised Value</p>
                </div>
            </div>

            <div className="bg-white border text-sm border-slate-200 rounded-lg shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        {table.getHeaderGroups().map(headerGroup => (
                            <tr key={headerGroup.id} className="bg-slate-50 border-b border-slate-200">
                                {headerGroup.headers.map(header => (
                                    <th key={header.id} className="p-3 text-slate-600 font-semibold align-bottom">
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                header.column.columnDef.header,
                                                header.getContext()
                                            )}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody>
                        {table.getRowModel().rows.map(row => (
                            <tr
                                key={row.id}
                                className={`border-b border-slate-100 hover:bg-slate-50/50 ${!row.original.is_leaf ? 'bg-indigo-50/10' : ''}`}
                            >
                                {row.getVisibleCells().map(cell => (
                                    <td key={cell.id} className="p-2 py-3 align-top">
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
