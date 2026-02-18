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
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { toast } from "sonner"
import { Loader2, Plus, Trash2, Camera, AlertCircle, Save, Check, ChevronsUpDown, Store, PackagePlus, X } from "lucide-react"
import { uploadGRNEvidence, bulkReceiveStock } from "@/app/dashboard/projects/[id]/inventory/actions"
import { cn } from "@/lib/utils"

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
    isNewItem: boolean
    newItemName: string
    newItemCode: string
    newItemUnit: string
}

const PREDEFINED_STORES = [
    "Regional Manager Kandy-East",
    "RSC Central",
    "Local Supplier",
    "Head Office",
    "Site Transfer"
]

export function BulkGRNForm({ projectId, inventoryItems }: Props) {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [rows, setRows] = useState<GRNRow[]>([{
        id: '1',
        inventoryId: '',
        billQty: 0,
        actualQty: 0,
        discrepancy: 0,
        isNewItem: false,
        newItemName: '',
        newItemCode: '',
        newItemUnit: 'Units'
    }])

    // Header State
    const [minNumber, setMinNumber] = useState('')
    const [vehicleNo, setVehicleNo] = useState('')
    const [issuedFrom, setIssuedFrom] = useState('')
    const [openStore, setOpenStore] = useState(false)
    const [isCreatingStore, setIsCreatingStore] = useState(false)
    const [storeSearch, setStoreSearch] = useState("")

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
            discrepancy: 0,
            isNewItem: false,
            newItemName: '',
            newItemCode: '',
            newItemUnit: 'Units'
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
        const validItems = rows.filter(r => {
            if (r.isNewItem) {
                return r.newItemName && r.actualQty > 0
            }
            return r.inventoryId && r.actualQty > 0
        })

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
            inventoryId: r.isNewItem ? undefined : r.inventoryId,
            billQty: r.billQty || 0,
            actualQty: r.actualQty,
            newItemName: r.isNewItem ? r.newItemName : undefined,
            newItemCode: r.isNewItem ? r.newItemCode : undefined,
            newItemUnit: r.isNewItem ? r.newItemUnit : undefined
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
                        <div className="flex flex-col space-y-2">
                            <Label>Issued From (Store)</Label>
                            {isCreatingStore ? (
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Enter New Store Name..."
                                        value={issuedFrom}
                                        onChange={(e) => setIssuedFrom(e.target.value)}
                                        className="bg-blue-50 border-blue-200"
                                        autoFocus
                                    />
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => {
                                            setIsCreatingStore(false)
                                            setIssuedFrom('')
                                        }}
                                        title="Cancel / Back to List"
                                    >
                                        <X className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                </div>
                            ) : (
                                <Popover open={openStore} onOpenChange={setOpenStore}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={openStore}
                                            className="w-full justify-between font-normal"
                                        >
                                            {issuedFrom ? (
                                                <span className="truncate">{issuedFrom}</span>
                                            ) : (
                                                <span className="text-muted-foreground">Select Store...</span>
                                            )}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Search store..." />
                                            <CommandList>
                                                <CommandGroup>
                                                    <CommandItem
                                                        onSelect={() => {
                                                            setIsCreatingStore(true)
                                                            setOpenStore(false)
                                                            setIssuedFrom('')
                                                        }}
                                                        className="text-blue-600 font-medium cursor-pointer bg-blue-50/50"
                                                    >
                                                        <Plus className="mr-2 h-4 w-4" />
                                                        Create New Store
                                                    </CommandItem>
                                                    {PREDEFINED_STORES.map((store) => (
                                                        <CommandItem
                                                            key={store}
                                                            value={store}
                                                            onSelect={(currentValue) => {
                                                                setIssuedFrom(store)
                                                                setOpenStore(false)
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    issuedFrom === store ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            {store}
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            )}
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
                                <TableHead className="w-[45%]">Item Description</TableHead>
                                <TableHead className="w-[15%]">Bill Qty</TableHead>
                                <TableHead className="w-[15%]">Actual Qty</TableHead>
                                <TableHead className="w-[15%]">Discrepancy</TableHead>
                                <TableHead className="w-[5%]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((row, index) => (
                                <TableRow key={row.id}>
                                    <TableCell>
                                        <div className="space-y-2">
                                            {/* Toggle between Select and New Item */}
                                            <div className="flex items-center justify-between mb-2">
                                                <Label className="text-xs text-muted-foreground">
                                                    {row.isNewItem ? "Creating New Item" : "Select from Inventory"}
                                                </Label>

                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className={cn(
                                                        "h-6 text-xs px-2",
                                                        row.isNewItem ? "text-slate-500" : "text-blue-600 bg-blue-50 hover:bg-blue-100 hover:text-blue-700"
                                                    )}
                                                    onClick={() => updateRow(row.id, 'isNewItem', !row.isNewItem)}
                                                >
                                                    {row.isNewItem ? "Cancel (Select Existing)" : (
                                                        <>
                                                            <PackagePlus className="w-3 h-3 mr-1" />
                                                            Create New Item
                                                        </>
                                                    )}
                                                </Button>
                                            </div>

                                            {row.isNewItem ? (
                                                <div className="grid grid-cols-3 gap-2 p-2 bg-slate-50 rounded-md border border-dashed border-slate-200">
                                                    <div className="col-span-2">
                                                        <Input
                                                            placeholder="Item Name (e.g. 20mm PVC)"
                                                            className="h-8 bg-white"
                                                            value={row.newItemName}
                                                            onChange={(e) => updateRow(row.id, 'newItemName', e.target.value)}
                                                        />
                                                    </div>
                                                    <Input
                                                        placeholder="Code"
                                                        className="h-8 bg-white"
                                                        value={row.newItemCode}
                                                        onChange={(e) => updateRow(row.id, 'newItemCode', e.target.value)}
                                                    />
                                                    <Input
                                                        placeholder="Unit (e.g. Nos)"
                                                        className="h-8 col-span-3 bg-white"
                                                        value={row.newItemUnit}
                                                        onChange={(e) => updateRow(row.id, 'newItemUnit', e.target.value)}
                                                    />
                                                </div>
                                            ) : (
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
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top pt-8">
                                        <Input
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            value={row.billQty || ''}
                                            onChange={(e) => updateRow(row.id, 'billQty', Number(e.target.value))}
                                        />
                                    </TableCell>
                                    <TableCell className="align-top pt-8">
                                        <Input
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            className="font-bold bg-green-50 border-green-200"
                                            value={row.actualQty || ''}
                                            onChange={(e) => updateRow(row.id, 'actualQty', Number(e.target.value))}
                                        />
                                    </TableCell>
                                    <TableCell className="align-top pt-9">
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
                                    <TableCell className="align-top pt-8">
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
                            ))}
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
