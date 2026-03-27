'use client'

import { useState } from "react"
import Link from "next/link"
import {
    TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    ReceiveStockDialog,
    ConsumeStockDialog,
    InventoryHistoryDialog
} from "@/components/inventory/TransactionDialogs"
import { ReturnToStoreDialog } from "@/components/inventory/ReturnToStoreDialog"
import { CategoryManager } from "@/components/inventory/CategoryManager"
import type { Category } from "@/app/dashboard/projects/[id]/inventory/category-actions"
import {
    Search, ClipboardList, BarChart3, FileText, Package, AlertTriangle,
    ChevronDown, ChevronRight, Folder, FolderOpen, ChevronsDownUp, ChevronsUpDown, Trash2
} from "lucide-react"
import { deleteItem } from "@/app/dashboard/projects/[id]/inventory/actions"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export interface InventoryItem {
    id: string
    item_name: string
    item_code: string | null
    unit: string
    quantity_in_stock: number
    reorder_level: number
    category_id: string | null
    last_unit_rate: number | null
}

interface Props {
    data: InventoryItem[]
    projectId: string
    categories: Category[]
    isReadOnly?: boolean
}

export function InventoryTable({ data, projectId, categories, isReadOnly = false }: Props) {
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<'ALL' | 'LOW'>('ALL')
    // Initialize with all category IDs so it's collapsed by default
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set(categories.map(c => c.id)))

    // ─── Filtering ───
    const filteredData = data.filter(item => {
        const matchesSearch = item.item_name.toLowerCase().includes(search.toLowerCase()) ||
            (item.item_code || '').toLowerCase().includes(search.toLowerCase())
        const matchesStockFilter = filter === 'ALL' || item.quantity_in_stock <= item.reorder_level
        return matchesSearch && matchesStockFilter
    })

    const lowStockCount = data.filter(i => i.quantity_in_stock <= i.reorder_level).length
    const totalValue = data.reduce((sum, i) => sum + ((i.quantity_in_stock || 0) * (i.last_unit_rate || 0)), 0)

    // ─── Grouping by category ───
    // Build: parent category → child categories → items
    const rootCategories = categories.filter(c => c.parent_id === null)
    const getChildren = (parentId: string) => categories.filter(c => c.parent_id === parentId)
    const getItemsForCategory = (catId: string) => filteredData.filter(i => i.category_id === catId)
    const uncategorizedItems = filteredData.filter(i => !i.category_id)

    const hasCategories = categories.length > 0

    const toggleGroup = (id: string) => {
        setCollapsedGroups(prev => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    // All category IDs for expand/collapse all
    const allGroupIds = categories.map(c => c.id)
    const allCollapsed = allGroupIds.length > 0 && allGroupIds.every(id => collapsedGroups.has(id))

    const collapseAll = () => setCollapsedGroups(new Set(allGroupIds))
    const expandAll = () => setCollapsedGroups(new Set())

    const formatLKR = (amount: number) => {
        if (!amount) return '-'
        return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    }

    // Count items under a root category (including children)
    const countItemsUnder = (rootId: string): number => {
        const childCats = getChildren(rootId)
        let count = getItemsForCategory(rootId).length
        childCats.forEach(c => { count += getItemsForCategory(c.id).length })
        return count
    }

    return (
        <div className="space-y-6">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                {/* Search and basic filters row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                            <Input placeholder="Search items or codes..." className="pl-9 w-[250px]" value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>
                        <Button variant={filter === 'ALL' ? 'secondary' : 'outline'} size="sm" onClick={() => setFilter('ALL')}>
                            All ({data.length})
                        </Button>
                        <Button variant={filter === 'LOW' ? 'destructive' : 'outline'} size="sm" onClick={() => setFilter('LOW')}>
                            <AlertTriangle className="mr-1 h-3 w-3" /> Low Stock ({lowStockCount})
                        </Button>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        {hasCategories && (
                            <Button variant="ghost" size="sm" className="text-slate-500" onClick={allCollapsed ? expandAll : collapseAll}>
                                {allCollapsed ? <ChevronsUpDown className="mr-1 h-4 w-4" /> : <ChevronsDownUp className="mr-1 h-4 w-4" />}
                                {allCollapsed ? 'Expand All' : 'Collapse All'}
                            </Button>
                        )}
                        {!isReadOnly && (
                            <>
                                <CategoryManager projectId={projectId} categories={categories} />
                                <ReturnToStoreDialog projectId={projectId} inventory={data.map(i => ({ id: i.id, item_name: i.item_name, quantity_in_stock: i.quantity_in_stock, unit: i.unit }))} />
                            </>
                        )}
                        <Button variant="outline" size="sm" asChild>
                            <Link href={`/dashboard/projects/${projectId}/inventory/mins`}><FileText className="mr-2 h-4 w-4" /> MIN History</Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={`/dashboard/projects/${projectId}/inventory/reports`}><BarChart3 className="mr-2 h-4 w-4" /> Reports</Link>
                        </Button>
                        {!isReadOnly && (
                            <Button asChild size="sm">
                                <Link href={`/dashboard/projects/${projectId}/inventory/receive`}><ClipboardList className="mr-2 h-4 w-4" /> New GRN</Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col h-[calc(100vh-21rem)]">
                {/* Desktop View (Table) */}
                <div className="hidden md:block overflow-auto flex-1 bg-white">
                    <table className="w-full text-sm text-left">
                        <thead className="text-[11px] font-semibold text-[#6B7280] bg-slate-50 border-b border-[#E2E5EB] sticky top-0 uppercase z-10 tracking-wider">
                            <TableRow className="border-0 bg-slate-50 hover:bg-slate-50">
                                <TableHead className="w-[50px] bg-transparent">Status</TableHead>
                                <TableHead className="w-[100px] bg-transparent">Item Code</TableHead>
                                <TableHead className="bg-transparent">Item Name</TableHead>
                                <TableHead className="text-right bg-transparent">Qty</TableHead>
                                <TableHead className="bg-transparent">Unit</TableHead>
                                <TableHead className="text-right bg-transparent">Unit Rate</TableHead>
                                <TableHead className="text-right bg-transparent">Est. Value</TableHead>
                                <TableHead className="text-right bg-transparent">Actions</TableHead>
                            </TableRow>
                        </thead>
                        <TableBody>
                            {hasCategories ? (
                                <>
                                    {/* Grouped by Category */}
                                    {rootCategories.map(root => {
                                        const childCats = getChildren(root.id)
                                        const directItems = getItemsForCategory(root.id)
                                        const totalUnder = countItemsUnder(root.id)
                                        const isCollapsed = collapsedGroups.has(root.id)

                                        if (totalUnder === 0 && search) return null

                                        return (
                                            <GroupBlock key={root.id}>
                                                {/* Root Category Header */}
                                                <TableRow
                                                    className="bg-[#D97706]/10 hover:bg-[#D97706]/20 cursor-pointer border-t-2 border-[#D97706]/30"
                                                    onClick={() => toggleGroup(root.id)}
                                                >
                                                    <TableCell colSpan={8}>
                                                        <div className="flex items-center gap-2">
                                                            {isCollapsed ? <ChevronRight className="h-4 w-4 text-amber-600" /> : <ChevronDown className="h-4 w-4 text-amber-600" />}
                                                            <Folder className="h-4 w-4 text-amber-500" />
                                                            <span className="font-bold text-slate-800">{root.name}</span>
                                                            <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700 border-amber-200">
                                                                {totalUnder} items
                                                            </Badge>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>

                                                {!isCollapsed && (
                                                    <>
                                                        {/* Direct items under root */}
                                                        {directItems.map(item => (
                                                            <ItemRow key={item.id} item={item} projectId={projectId} formatLKR={formatLKR} isReadOnly={isReadOnly} />
                                                        ))}

                                                        {/* Sub-categories */}
                                                        {childCats.map(child => {
                                                            const childItems = getItemsForCategory(child.id)
                                                            if (childItems.length === 0 && search) return null
                                                            const isChildCollapsed = collapsedGroups.has(child.id)

                                                            return (
                                                                <GroupBlock key={child.id}>
                                                                    <TableRow
                                                                        className="bg-[#1B3A6B]/5 hover:bg-[#1B3A6B]/10 cursor-pointer"
                                                                        onClick={() => toggleGroup(child.id)}
                                                                    >
                                                                        <TableCell colSpan={8}>
                                                                            <div className="flex items-center gap-2 pl-6">
                                                                                {isChildCollapsed ? <ChevronRight className="h-3 w-3 text-slate-400" /> : <ChevronDown className="h-3 w-3 text-slate-400" />}
                                                                                <FolderOpen className="h-3.5 w-3.5 text-slate-400" />
                                                                                <span className="font-semibold text-sm text-slate-600">{child.name}</span>
                                                                                <span className="text-xs text-slate-400">({childItems.length})</span>
                                                                            </div>
                                                                        </TableCell>
                                                                    </TableRow>
                                                                    {!isChildCollapsed && childItems.map(item => (
                                                                        <ItemRow key={item.id} item={item} projectId={projectId} formatLKR={formatLKR} indent isReadOnly={isReadOnly} />
                                                                    ))}
                                                                </GroupBlock>
                                                            )
                                                        })}
                                                    </>
                                                )}
                                            </GroupBlock>
                                        )
                                    })}

                                    {/* Uncategorized */}
                                    {uncategorizedItems.length > 0 && (
                                        <GroupBlock>
                                            <TableRow className="bg-[#1B3A6B]/5 border-t-2 border-[#E2E5EB]">
                                                <TableCell colSpan={8}>
                                                    <div className="flex items-center gap-2">
                                                        <Package className="h-4 w-4 text-slate-400" />
                                                        <span className="font-semibold text-slate-500">Uncategorized</span>
                                                        <span className="text-xs text-slate-400">({uncategorizedItems.length})</span>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                            {uncategorizedItems.map(item => (
                                                <ItemRow key={item.id} item={item} projectId={projectId} formatLKR={formatLKR} isReadOnly={isReadOnly} />
                                            ))}
                                        </GroupBlock>
                                    )}
                                </>
                            ) : (
                                /* No categories — flat list */
                                filteredData.length > 0 ? (
                                    filteredData.map(item => (
                                        <ItemRow key={item.id} item={item} projectId={projectId} formatLKR={formatLKR} isReadOnly={isReadOnly} />
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-32 text-center text-slate-500">
                                            <div className="flex flex-col items-center gap-3">
                                                <Package className="h-8 w-8 text-slate-300" />
                                                <p>No inventory items found.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )
                            )}
                        </TableBody>
                    </table>
                </div>
            </div>

            {/* Footer Summary */}
            {totalValue > 0 && (
                <div className="flex justify-end text-sm text-slate-500">
                    Total Estimated Stock Value: <strong className="ml-1 text-slate-900">{formatLKR(totalValue)}</strong>
                </div>
            )}
        </div>
    )
}

// ─── Item Row Component ───
function ItemRow({ item, projectId, formatLKR, indent, isReadOnly = false }: {
    item: InventoryItem
    projectId: string
    formatLKR: (n: number) => string
    indent?: boolean
    isReadOnly?: boolean
}) {
    const isLow = item.quantity_in_stock <= item.reorder_level
    const estValue = (item.quantity_in_stock || 0) * (item.last_unit_rate || 0)

    return (
        <TableRow className="hover:bg-[#1B3A6B]/[0.03] transition-colors">
            <TableCell>
                <Badge variant={isLow ? "destructive" : "outline"} className={isLow ? '' : 'bg-[#2D8B5F]/10 text-[#2D8B5F] border-[#2D8B5F]/20 font-medium'}>
                    {isLow ? 'Low' : 'OK'}
                </Badge>
            </TableCell>
            <TableCell className="font-mono text-xs text-slate-500">{item.item_code || '-'}</TableCell>
            <TableCell className={cn("font-medium text-slate-900", indent && "pl-10")}>
                {item.item_name}
            </TableCell>
            <TableCell className="text-right font-mono font-semibold">
                {Number(item.quantity_in_stock).toLocaleString()}
            </TableCell>
            <TableCell className="text-sm text-slate-500">{item.unit}</TableCell>
            <TableCell className="text-right text-sm font-mono text-slate-500">
                {item.last_unit_rate ? formatLKR(item.last_unit_rate) : '-'}
            </TableCell>
            <TableCell className="text-right text-sm font-mono font-semibold">
                {estValue > 0 ? formatLKR(estValue) : '-'}
            </TableCell>
            <TableCell className="text-right">
                <div className="flex justify-end items-center gap-1">
                    <InventoryHistoryDialog inventoryId={item.id} itemName={item.item_name} projectId={projectId} />
                    {!isReadOnly && (
                        <>
                            <ReceiveStockDialog projectId={projectId} inventoryId={item.id} itemName={item.item_name} unit={item.unit} />
                            <ConsumeStockDialog projectId={projectId} inventoryId={item.id} itemName={item.item_name} unit={item.unit} />
                            <DeleteItemButton inventoryId={item.id} itemName={item.item_name} projectId={projectId} />
                        </>
                    )}
                </div>
            </TableCell>
        </TableRow>
    )
}

// ─── Group wrapper (just a fragment) ───
function GroupBlock({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}

// ─── Delete Button ───
function DeleteItemButton({ inventoryId, itemName, projectId }: { inventoryId: string; itemName: string; projectId: string }) {
    const [deleting, setDeleting] = useState(false)

    const handleDelete = async () => {
        if (!confirm(`Delete "${itemName}" and all its history?`)) return
        setDeleting(true)
        const res = await deleteItem(inventoryId, projectId)
        setDeleting(false)
        if (res.success) {
            toast.success(res.message)
        } else {
            toast.error(res.message)
        }
    }

    return (
        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-600" onClick={handleDelete} disabled={deleting}>
            <Trash2 className="h-3.5 w-3.5" />
        </Button>
    )
}
