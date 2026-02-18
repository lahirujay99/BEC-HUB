'use client'

import { useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    AlertTriangle,
    Search,
    Filter,
    Package,
    FileTextIcon
} from "lucide-react"
import {
    ReceiveStockDialog,
    ConsumeStockDialog,
    AdjustStockDialog,
    InventoryHistoryDialog
} from "./TransactionDialogs"

interface InventoryItem {
    id: string
    project_id: string
    item_name: string
    unit: string
    quantity_in_stock: number
    reorder_level: number
    category?: string
}

interface Props {
    data: InventoryItem[]
    projectId: string
}

export function InventoryTable({ data, projectId }: Props) {
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<'ALL' | 'LOW'>('ALL')

    const filteredData = data.filter(item => {
        const matchesSearch = item.item_name.toLowerCase().includes(search.toLowerCase())

        if (filter === 'LOW') {
            return matchesSearch && (Number(item.quantity_in_stock) <= Number(item.reorder_level))
        }

        return matchesSearch
    })

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex items-center gap-2">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                        placeholder="Search materials..."
                        className="pl-9"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    <Button
                        variant={filter === 'ALL' ? "secondary" : "ghost"}
                        size="sm"
                        onClick={() => setFilter('ALL')}
                    >
                        All Items
                    </Button>
                    <Button
                        variant={filter === 'LOW' ? "destructive" : "ghost"}
                        size="sm"
                        className={filter === 'LOW' ? "bg-red-100 text-red-700 hover:bg-red-200" : "text-slate-500"}
                        onClick={() => setFilter('LOW')}
                    >
                        Low Stock
                    </Button>

                    <div className="h-4 w-px bg-slate-200 mx-2"></div>

                    <Button
                        variant="default"
                        size="sm"
                        className="bg-slate-900 text-white hover:bg-slate-800"
                        onClick={() => window.location.href = `inventory/receive`}
                    >
                        <Package className="mr-2 h-3.5 w-3.5" />
                        New GRN
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        className="ml-2"
                        onClick={() => window.location.href = `inventory/reports`}
                    >
                        <FileTextIcon className="mr-2 h-3.5 w-3.5" />
                        Reports
                    </Button>
                </div>
            </div>

            {/* Table */}
            <div className="rounded-md border bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Status</TableHead>
                            <TableHead>Item Name</TableHead>
                            <TableHead className="text-right">Quantity</TableHead>
                            <TableHead className="text-right">Unit</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredData.length > 0 ? (
                            filteredData.map((item) => {
                                const isLow = Number(item.quantity_in_stock) <= Number(item.reorder_level)
                                return (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            {isLow ? (
                                                <Badge variant="destructive" className="flex w-fit gap-1 items-center bg-red-100 text-red-700 hover:bg-red-100 border-red-200">
                                                    <AlertTriangle className="h-3 w-3" /> Low
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                                                    In Stock
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-medium text-slate-900">{item.item_name}</TableCell>
                                        <TableCell className={`text-right font-bold text-lg ${isLow ? 'text-red-600' : 'text-slate-700'}`}>
                                            {item.quantity_in_stock}
                                        </TableCell>
                                        <TableCell className="text-right text-slate-500 capitalize">{item.unit}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end items-center gap-2">
                                                <InventoryHistoryDialog
                                                    inventoryId={item.id}
                                                    itemName={item.item_name}
                                                />
                                                <div className="h-4 w-px bg-slate-200 mx-1"></div>
                                                <ReceiveStockDialog
                                                    projectId={projectId}
                                                    inventoryId={item.id}
                                                    itemName={item.item_name}
                                                    unit={item.unit}
                                                />
                                                <ConsumeStockDialog
                                                    projectId={projectId}
                                                    inventoryId={item.id}
                                                    itemName={item.item_name}
                                                    unit={item.unit}
                                                />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="bg-slate-50 p-3 rounded-full">
                                            <Package className="h-6 w-6 text-slate-400" />
                                        </div>
                                        <p>No inventory items found matching your filters.</p>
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
