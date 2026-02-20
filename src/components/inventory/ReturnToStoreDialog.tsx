'use client'

import { useState } from "react"
import { returnToStore } from "@/app/dashboard/projects/[id]/inventory/actions"
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, Undo2, Plus, Trash2 } from "lucide-react"

interface InventoryItem {
    id: string
    item_name: string
    quantity_in_stock: number
    unit: string
}

interface ReturnRow {
    id: string
    inventoryId: string
    quantity: number
}

export function ReturnToStoreDialog({
    projectId,
    inventory
}: {
    projectId: string
    inventory: InventoryItem[]
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [returnNoteNo, setReturnNoteNo] = useState('')
    const [storeName, setStoreName] = useState('')
    const [vehicleNo, setVehicleNo] = useState('')
    const [reason, setReason] = useState('')
    const [rows, setRows] = useState<ReturnRow[]>([{ id: '1', inventoryId: '', quantity: 0 }])

    const addRow = () => setRows([...rows, { id: Math.random().toString(36).substr(2, 9), inventoryId: '', quantity: 0 }])
    const removeRow = (id: string) => { if (rows.length > 1) setRows(rows.filter(r => r.id !== id)) }

    const handleSubmit = async () => {
        if (!returnNoteNo) { toast.error("Return Note No. is required"); return }

        const validItems = rows.filter(r => r.inventoryId && r.quantity > 0)
        if (validItems.length === 0) { toast.error("Add at least one item with quantity"); return }

        setLoading(true)
        const res = await returnToStore(
            projectId,
            { returnNoteNo, storeName, vehicleNo, reason },
            validItems.map(r => ({ inventoryId: r.inventoryId, quantity: r.quantity }))
        )
        setLoading(false)

        if (res.success) {
            toast.success(res.message)
            setOpen(false)
            setReturnNoteNo(''); setStoreName(''); setVehicleNo(''); setReason('')
            setRows([{ id: '1', inventoryId: '', quantity: 0 }])
        } else {
            toast.error(res.message)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-orange-600 border-orange-200 hover:bg-orange-50">
                    <Undo2 className="mr-2 h-4 w-4" /> Return to Store
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Return Materials to Store</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <Label>Return Note No. *</Label>
                            <Input placeholder="e.g. RTN-001" value={returnNoteNo} onChange={(e) => setReturnNoteNo(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Store Name</Label>
                            <Input placeholder="Return to..." value={storeName} onChange={(e) => setStoreName(e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Vehicle No.</Label>
                        <Input placeholder="e.g. LM1572" value={vehicleNo} onChange={(e) => setVehicleNo(e.target.value)} />
                    </div>

                    <div className="space-y-2">
                        <Label>Reason for Return</Label>
                        <Textarea placeholder="e.g. Excess materials, wrong specification..." value={reason} onChange={(e) => setReason(e.target.value)} />
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-sm font-semibold">Items to Return</Label>
                            <Button variant="outline" size="sm" onClick={addRow}>
                                <Plus className="h-3 w-3 mr-1" /> Add
                            </Button>
                        </div>

                        {rows.map((row) => (
                            <div key={row.id} className="flex items-center gap-2">
                                <Select value={row.inventoryId} onValueChange={(val) => setRows(rows.map(r => r.id === row.id ? { ...r, inventoryId: val } : r))}>
                                    <SelectTrigger className="flex-1"><SelectValue placeholder="Select item..." /></SelectTrigger>
                                    <SelectContent>
                                        {inventory.filter(i => i.quantity_in_stock > 0).map(item => (
                                            <SelectItem key={item.id} value={item.id}>
                                                {item.item_name} (Stock: {item.quantity_in_stock} {item.unit})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Input type="number" min="0" step="0.01" placeholder="Qty" className="w-[100px]" value={row.quantity || ''} onChange={(e) => setRows(rows.map(r => r.id === row.id ? { ...r, quantity: Number(e.target.value) } : r))} />
                                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-500 shrink-0" onClick={() => removeRow(row.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>

                    <Button onClick={handleSubmit} disabled={loading} className="w-full bg-orange-600 hover:bg-orange-700">
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Undo2 className="mr-2 h-4 w-4" />}
                        Process Return
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
