import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Package, AlertTriangle, CheckCircle, ArrowRight } from "lucide-react"
import Link from "next/link"

interface InventoryItem {
    id: string
    item_name: string
    quantity_in_stock: number
    unit: string
    reorder_level: number
}

interface InventoryAlertCardProps {
    projectId: string
    inventory: InventoryItem[]
}

export function InventoryAlertCard({ projectId, inventory }: InventoryAlertCardProps) {
    const lowStockItems = inventory.filter(
        item => Number(item.quantity_in_stock) <= Number(item.reorder_level)
    )
    const inStockItems = inventory.length - lowStockItems.length

    return (
        <Card className="overflow-hidden">
            <CardHeader className="pb-2 bg-gradient-to-r from-amber-50/80 to-orange-50/50">
                <CardTitle className="text-sm font-semibold text-slate-700 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-amber-600" />
                        Inventory Status
                    </span>
                    <Link
                        href={`/dashboard/projects/${projectId}/inventory`}
                        className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-medium"
                    >
                        Manage <ArrowRight className="h-3 w-3" />
                    </Link>
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
                {/* Summary Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center p-3 rounded-xl bg-emerald-50 ring-1 ring-emerald-100">
                        <div className="flex items-center justify-center gap-1.5 mb-1">
                            <CheckCircle className="h-4 w-4 text-emerald-600" />
                            <span className="text-2xl font-bold text-emerald-600">{inStockItems}</span>
                        </div>
                        <p className="text-xs text-emerald-700 font-medium">In Stock</p>
                    </div>
                    <div className={`text-center p-3 rounded-xl ring-1 ${lowStockItems.length > 0 ? 'bg-red-50 ring-red-100' : 'bg-slate-50 ring-slate-100'}`}>
                        <div className="flex items-center justify-center gap-1.5 mb-1">
                            {lowStockItems.length > 0 && (
                                <span className="relative flex h-2 w-2 mr-0.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                                </span>
                            )}
                            <AlertTriangle className={`h-4 w-4 ${lowStockItems.length > 0 ? 'text-red-600' : 'text-slate-400'}`} />
                            <span className={`text-2xl font-bold ${lowStockItems.length > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                                {lowStockItems.length}
                            </span>
                        </div>
                        <p className={`text-xs font-medium ${lowStockItems.length > 0 ? 'text-red-700' : 'text-slate-500'}`}>Low Stock</p>
                    </div>
                </div>

                {/* Low Stock Items List */}
                {lowStockItems.length > 0 ? (
                    <div className="space-y-2">
                        <p className="text-xs font-medium text-slate-600 uppercase tracking-wider">Needs Restock</p>
                        {lowStockItems.slice(0, 3).map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between p-2.5 rounded-lg bg-red-50 border border-red-100 hover:bg-red-100/50 transition-colors"
                            >
                                <span className="text-sm font-medium text-slate-700 truncate flex-1">
                                    {item.item_name}
                                </span>
                                <Badge variant="destructive" className="text-xs ml-2">
                                    {item.quantity_in_stock} {item.unit}
                                </Badge>
                            </div>
                        ))}
                        {lowStockItems.length > 3 && (
                            <p className="text-xs text-slate-500 text-center">
                                +{lowStockItems.length - 3} more items low on stock
                            </p>
                        )}
                    </div>
                ) : inventory.length > 0 ? (
                    <div className="text-center py-4">
                        <div className="inline-flex items-center justify-center rounded-full bg-emerald-100 p-2 mb-2">
                            <CheckCircle className="h-6 w-6 text-emerald-500" />
                        </div>
                        <p className="text-sm text-emerald-700 font-medium">All items well stocked!</p>
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <div className="inline-flex items-center justify-center rounded-full bg-slate-100 p-2 mb-2">
                            <Package className="h-6 w-6 text-slate-300" />
                        </div>
                        <p className="text-sm text-slate-500">No inventory items</p>
                        <p className="text-xs text-slate-400 mt-0.5">Add items to track stock</p>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
