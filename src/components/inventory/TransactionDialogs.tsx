'use client'

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    ArrowDownIcon,
    ArrowUpIcon,
    HistoryIcon,
    AlertCircleIcon,
    Loader2
} from "lucide-react"
import { manageStock, getInventoryHistory } from "@/app/dashboard/projects/[id]/inventory/actions"
import { toast } from "sonner"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { format } from "date-fns"

interface BaseProps {
    projectId: string
    inventoryId: string
    itemName: string
    unit: string
}

export function ReceiveStockDialog({ projectId, inventoryId, itemName, unit }: BaseProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function onSubmit(formData: FormData) {
        setLoading(true)
        const res = await manageStock(projectId, inventoryId, 'RECEIVE', formData)
        setLoading(false)

        if (res.success) {
            toast.success(res.message)
            setOpen(false)
        } else {
            toast.error(res.message)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1 text-green-600 border-green-200 hover:bg-green-50">
                    <ArrowDownIcon className="h-3.5 w-3.5" /> Receive
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Receive Stock: {itemName}</DialogTitle>
                    <DialogDescription>
                        Record new materials arriving at the site.
                    </DialogDescription>
                </DialogHeader>
                <form action={onSubmit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label>Quantity ({unit})</Label>
                        <Input name="quantity" type="number" step="0.01" required min="0" placeholder="e.g. 50" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Reference Number (GRN / Delivery Note)</Label>
                        <Input name="reference_number" placeholder="e.g. GRN-2024-001" required />
                    </div>
                    <div className="grid gap-2">
                        <Label>Notes (Optional)</Label>
                        <Textarea name="reason" placeholder="e.g. Delivered by Hardware Store X" />
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading} className="bg-green-600 hover:bg-green-700 text-white">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Receipt
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export function ConsumeStockDialog({ projectId, inventoryId, itemName, unit }: BaseProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function onSubmit(formData: FormData) {
        setLoading(true)
        const res = await manageStock(projectId, inventoryId, 'CONSUME', formData)
        setLoading(false)

        if (res.success) {
            toast.success(res.message)
            setOpen(false)
        } else {
            toast.error(res.message)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1 text-red-600 border-red-200 hover:bg-red-50">
                    <ArrowUpIcon className="h-3.5 w-3.5" /> Consume
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Consume Stock: {itemName}</DialogTitle>
                    <DialogDescription>
                        Record materials used or issued to site.
                    </DialogDescription>
                </DialogHeader>
                <form action={onSubmit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label>Quantity ({unit})</Label>
                        <Input name="quantity" type="number" step="0.01" required min="0" placeholder="e.g. 10" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Reason / Location</Label>
                        <Input name="reason" placeholder="e.g. Used for Foundation / Issued to Mason" required />
                    </div>
                    <div className="grid gap-2">
                        <Label>Reference (Optional)</Label>
                        <Input name="reference_number" placeholder="e.g. Site Log ID" />
                    </div>
                    <DialogFooter>
                        <Button type="submit" variant="destructive" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Consumption
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export function AdjustStockDialog({ projectId, inventoryId, itemName, unit }: BaseProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function onSubmit(formData: FormData) {
        setLoading(true)
        const res = await manageStock(projectId, inventoryId, 'ADJUST', formData)
        setLoading(false)

        if (res.success) {
            toast.success(res.message)
            setOpen(false)
        } else {
            toast.error(res.message)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1 text-orange-600 border-orange-200 hover:bg-orange-50">
                    <AlertCircleIcon className="h-3.5 w-3.5" /> Adjust
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Adjust Stock: {itemName}</DialogTitle>
                    <DialogDescription>
                        Record damages, wastage, or inventory corrections.
                        <br />
                        <span className="text-orange-600 font-medium">This will DEDUCT stock.</span>
                    </DialogDescription>
                </DialogHeader>
                <form action={onSubmit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label>Quantity to Deduct ({unit})</Label>
                        <Input name="quantity" type="number" step="0.01" required min="0" placeholder="e.g. 1" />
                    </div>
                    <div className="grid gap-2">
                        <Label>Reason for Adjustment</Label>
                        <Select name="reason" required>
                            <SelectTrigger>
                                <SelectValue placeholder="Select Reason" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Damaged / Broken">Damaged / Broken</SelectItem>
                                <SelectItem value="Expired">Expired</SelectItem>
                                <SelectItem value="Lost / Stolen">Lost / Stolen</SelectItem>
                                <SelectItem value="Correction (Count Mismatch)">Correction (Count Mismatch)</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label>Reference / Note</Label>
                        <Input name="reference_number" placeholder="Optional details..." />
                    </div>
                    <DialogFooter>
                        <Button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Adjustment
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

interface HistoryProps {
    inventoryId: string
    itemName: string
    projectId: string
}

interface Transaction {
    id: string
    created_at: string
    type: string
    quantity: number
    reference_number?: string
    reason?: string
    profiles?: { full_name: string }
}

export function InventoryHistoryDialog({ inventoryId, itemName, projectId: _projectId }: HistoryProps) {
    const [open, setOpen] = useState(false)
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (open) {
            const loadHistory = async () => {
                setLoading(true)
                const data = await getInventoryHistory(inventoryId)
                setTransactions(data || [])
                setLoading(false)
            }
            loadHistory()
        }
    }, [open, inventoryId])

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-500">
                    <HistoryIcon className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Transaction History: {itemName}</DialogTitle>
                </DialogHeader>

                {loading ? (
                    <div className="flex justify-center p-8">
                        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Qty</TableHead>
                                <TableHead>Ref / Reason</TableHead>
                                <TableHead>By</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.length > 0 ? (
                                transactions.map((tx) => (
                                    <TableRow key={tx.id}>
                                        <TableCell className="text-xs text-slate-500">
                                            {format(new Date(tx.created_at), 'MMM d, yyyy')}
                                            <br />
                                            {format(new Date(tx.created_at), 'h:mm a')}
                                        </TableCell>
                                        <TableCell>
                                            <span className={`text-xs font-medium px-2 py-1 rounded-full border ${tx.type === 'RECEIVE' ? 'bg-green-50 text-green-700 border-green-200' :
                                                tx.type === 'CONSUME' ? 'bg-red-50 text-red-700 border-red-200' :
                                                    tx.type === 'ADJUST' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                                        'bg-slate-100 text-slate-700 border-slate-200'
                                                }`}>
                                                {tx.type}
                                            </span>
                                        </TableCell>
                                        <TableCell className="font-mono font-bold">
                                            {tx.type === 'CONSUME' || tx.type === 'ADJUST' ? '-' : '+'}{tx.quantity}
                                        </TableCell>
                                        <TableCell className="text-sm">
                                            <div className="font-medium text-slate-900">
                                                {tx.reference_number === 'Daily Log'
                                                    ? `Daily Log (${format(new Date(tx.created_at), 'MMM d, yyyy')})`
                                                    : (tx.reference_number || '-')}
                                            </div>
                                            <div className="text-slate-500 text-xs">{tx.reason}</div>
                                        </TableCell>
                                        <TableCell className="text-xs text-slate-500">
                                            {tx.profiles?.full_name || 'Unknown'}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                                        No transactions recorded.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </DialogContent>
        </Dialog>
    )
}
