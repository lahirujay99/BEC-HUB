'use client'

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2, Plus, Trash2, Camera, AlertCircle, Save } from "lucide-react"
import { uploadGRNEvidence, bulkReceiveStock } from "@/app/dashboard/projects/[id]/inventory/actions"

interface InventoryItem {
    id: string
    item_name: string
    item_code: string | null
    unit: string
}

interface Props {
    projectId: string
    inventoryItems: InventoryItem[]
}

interface GRNRow {
    id: string
    inventoryId: string
    billQty: number
    actualQty: number
    discrepancy: number
}

export function BulkGRNForm({ projectId, inventoryItems }: Props) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [rows, setRows] = useState<GRNRow[]>([{ id: '1', inventoryId: '', billQty: 0, actualQty: 0, discrepancy: 0 }])

    // Header State
    const [minNumber, setMinNumber] = useState('')
    const [vehicleNo, setVehicleNo] = useState('')
    const [issuedFrom, setIssuedFrom] = useState('')
    const [date, setDate] = useState(new Date().toISOString().split('T')[0])
    const [evidenceUrl, setEvidenceUrl] = useState('')
    const [uploading, setUploading] = useState(false)

    // Handlers
    const addRow = () => {
        setRows([...rows, {
            id: Math.random().toString(36).substr(2, 9),
            inventoryId: '',
            billQty: 0,
            actualQty: 0,
            discrepancy: 0
        }])
    }

    const removeRow = (id: string) => {
        if (rows.length === 1) return
        setRows(rows.filter(r => r.id !== id))
    }

    const updateRow = (id: string, field: keyof GRNRow, value: any) => {
        setRows(rows.map(row => {
            if (row.id === id) {
                const newRow = { ...row, [field]: value }
                // Auto calc discrepancy
                if (field === 'billQty' || field === 'actualQty') {
                    newRow.discrepancy = (newRow.billQty || 0) - (newRow.actualQty || 0)
                }
                return newRow
            }
            return row
        }))
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setUploading(true)
        const formData = new FormData()
        formData.append('file', file)

        const res = await uploadGRNEvidence(projectId, formData)
        setUploading(false)

        if (res.success && res.url) {
            setEvidenceUrl(res.url)
            toast.success("Evidence uploaded")
        } else {
            toast.error(res.message || "Upload failed")
        }
    }

    const handleSubmit = async () => {
        if (!minNumber || !vehicleNo || !issuedFrom) {
            toast.error("Please fill all header details (MIN No, Vehicle, Store)")
            return
        }

        // Validate Rows
        const validItems = rows.filter(r => r.inventoryId && r.actualQty > 0)
        if (validItems.length === 0) {
            toast.error("Please add at least one valid item")
            return
        }

        setLoading(true)
        const res = await bulkReceiveStock(projectId, {
            minNumber,
            vehicleNo,
            issuedFrom,
            evidenceUrl,
            date
        }, validItems.map(r => ({
            inventoryId: r.inventoryId,
            billQty: r.billQty || 0,
            actualQty: r.actualQty
        })))

        setLoading(false)

        if (res.success) {
            toast.success(res.message)
            router.push(`/dashboard/projects/${projectId}/inventory`)
            router.refresh()
        } else {
            toast.error(res.message)
        }
    }

    return (
        <div className="space-y-6">

            {/* Header Section */}
            <Card>
                <CardHeader>
                    <CardTitle>Received Note Details</CardTitle>
                    <CardDescription>Enter details from the Material Issue Note (MIN).</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label>MIN Number</Label>
                            <Input
                                placeholder="e.g. 04100-2023-MIN-882"
                                value={minNumber}
                                onChange={(e) => setMinNumber(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Vehicle Number</Label>
                            <Input
                                placeholder="e.g. LM1572"
                                value={vehicleNo}
                                onChange={(e) => setVehicleNo(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Issued From (Store)</Label>
                            <Select value={issuedFrom} onValueChange={setIssuedFrom}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Store" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Regional Manager Kandy-East">Kandy-East (Regional)</SelectItem>
                                    <SelectItem value="RSC Central">RSC Central</SelectItem>
                                    <SelectItem value="Local Supplier">Local Supplier</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Date</Label>
                            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                        </div>
                    </div>

                    {/* Evidence Upload */}
                    <div className="mt-4 p-4 border rounded-md border-dashed bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-white rounded-full border flex items-center justify-center text-slate-500">
                                <Camera className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-900">Upload Signed MIN</p>
                                <p className="text-xs text-slate-500">
                                    {evidenceUrl ? "Evidence attached ✅" : "Attach a photo of the paper bill as proof."}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {uploading && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
                            <Input
                                type="file"
                                accept="image/*,.pdf"
                                className="w-[200px]"
                                onChange={handleFileUpload}
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Items Section */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Received Items</CardTitle>
                    <Button variant="outline" size="sm" onClick={addRow}>
                        <Plus className="h-4 w-4 mr-2" /> Add Item
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[30%]">Item Description</TableHead>
                                <TableHead className="w-[15%]">Bill Qty</TableHead>
                                <TableHead className="w-[15%]">Actual Qty</TableHead>
                                <TableHead className="w-[15%]">Discrepancy</TableHead>
                                <TableHead className="w-[5%]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((row, index) => {
                                const selectedItem = inventoryItems.find(i => i.id === row.inventoryId)
                                return (
                                    <TableRow key={row.id}>
                                        <TableCell>
                                            <Select
                                                value={row.inventoryId}
                                                onValueChange={(val) => updateRow(row.id, 'inventoryId', val)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Search Item..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {inventoryItems.map(item => (
                                                        <SelectItem key={item.id} value={item.id}>
                                                            {item.item_code ? `[${item.item_code}] ` : ''}{item.item_name} ({item.unit})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                value={row.billQty || ''}
                                                onChange={(e) => updateRow(row.id, 'billQty', Number(e.target.value))}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min="0"
                                                placeholder="0"
                                                className="font-bold bg-green-50 border-green-200"
                                                value={row.actualQty || ''}
                                                onChange={(e) => updateRow(row.id, 'actualQty', Number(e.target.value))}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {row.discrepancy > 0 && (
                                                <div className="flex items-center gap-1 text-red-600 font-medium text-sm animate-pulse">
                                                    <AlertCircle className="h-4 w-4" />
                                                    Short: {row.discrepancy}
                                                </div>
                                            )}
                                            {row.discrepancy < 0 && (
                                                <span className="text-blue-600 text-sm">Excess: {Math.abs(row.discrepancy)}</span>
                                            )}
                                            {row.discrepancy === 0 && row.actualQty > 0 && (
                                                <span className="text-green-600 text-sm">Matched</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-slate-400 hover:text-red-500"
                                                onClick={() => removeRow(row.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Footer Actions */}
            <div className="flex justify-end gap-3 sticky bottom-4">
                <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
                <Button size="lg" className="bg-green-700 hover:bg-green-800" onClick={handleSubmit} disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save GRN
                </Button>
            </div>
        </div>
    )
}
