'use client'

import { useState, useRef, useEffect } from "react"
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
import { Loader2, Plus, Trash2, Camera, Save, Check, ChevronsUpDown, PackagePlus, X, FileText, Upload, Sparkles, CheckCircle2, AlertCircle } from "lucide-react"
import { uploadGRNEvidence, bulkReceiveStock } from "@/app/dashboard/projects/[id]/inventory/actions"
import type { MINHeaderData, GRNItem } from "@/app/dashboard/projects/[id]/inventory/actions"
import { extractMinData } from "@/app/dashboard/actions/extract-min"
import type { MinExtraction } from "@/lib/schemas/min-extraction"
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
    unitRate: number
    totalValue: number
    acCode: string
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
    const [rows, setRows] = useState<GRNRow[]>([createEmptyRow()])

    // ─── Header State ───
    const [minNumber, setMinNumber] = useState('')
    const [storeName, setStoreName] = useState('')
    const [openStore, setOpenStore] = useState(false)
    const [isCreatingStore, setIsCreatingStore] = useState(false)
    const [requestingSite, setRequestingSite] = useState('')
    const [costCode, setCostCode] = useState('')
    const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0])
    const [mrRef, setMrRef] = useState('')
    const [mrDate, setMrDate] = useState('')
    const [costCentreNo, setCostCentreNo] = useState('')
    const [vehicleNo, setVehicleNo] = useState('')
    const [nameOfPerson, setNameOfPerson] = useState('')
    const [purpose, setPurpose] = useState('')
    const [generatedBy, setGeneratedBy] = useState('')
    const [approvedBy, setApprovedBy] = useState('')

    // ─── Evidence State ───
    const [evidenceUrl, setEvidenceUrl] = useState('')
    const [uploading, setUploading] = useState(false)

    // ─── AI Extraction State ───
    const [isExtracting, setIsExtracting] = useState(false)
    const [extractionStatus, setExtractionStatus] = useState<'idle' | 'success' | 'error'>('idle')
    const [extractFileName, setExtractFileName] = useState<string | null>(null)
    const extractInputRef = useRef<HTMLInputElement>(null)

    // ─── Idempotency State ───
    const [idempotencyKey, setIdempotencyKey] = useState('')

    useEffect(() => {
        setIdempotencyKey(crypto.randomUUID())
    }, [])

    // ─── Row Helpers ───
    function createEmptyRow(): GRNRow {
        return {
            id: Math.random().toString(36).substr(2, 9),
            inventoryId: '',
            billQty: 0,
            actualQty: 0,
            discrepancy: 0,
            unitRate: 0,
            totalValue: 0,
            acCode: '',
            isNewItem: false,
            newItemName: '',
            newItemCode: '',
            newItemUnit: 'Units'
        }
    }

    const addRow = () => setRows([...rows, createEmptyRow()])

    const removeRow = (id: string) => {
        if (rows.length === 1) return
        setRows(rows.filter(r => r.id !== id))
    }

    const updateRow = (id: string, field: keyof GRNRow, value: string | number | boolean) => {
        setRows(rows.map(row => {
            if (row.id === id) {
                const newRow = { ...row, [field]: value }
                // Auto-calc discrepancy
                if (field === 'billQty' || field === 'actualQty') {
                    newRow.discrepancy = (newRow.billQty || 0) - (newRow.actualQty || 0)
                }
                // Auto-calc total value
                if (field === 'actualQty' || field === 'unitRate') {
                    newRow.totalValue = (newRow.actualQty || 0) * (newRow.unitRate || 0)
                }
                return newRow
            }
            return row
        }))
    }

    // ─── Grand Total ───
    const grandTotal = rows.reduce((sum, r) => sum + (r.totalValue || 0), 0)

    // ─── Evidence Upload ───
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

    // ─── Submit ───
    const handleSubmit = async () => {
        if (!minNumber || !issueDate) {
            toast.error("MIN Number and Issue Date are required")
            return
        }

        const validItems = rows.filter(r => {
            if (r.isNewItem) return r.newItemName && r.actualQty > 0
            return r.inventoryId && r.actualQty > 0
        })

        if (validItems.length === 0) {
            toast.error("Please add at least one valid item with quantity")
            return
        }

        setLoading(true)

        const headerData: MINHeaderData = {
            minNumber,
            storeName,
            requestingSite,
            costCode,
            issueDate,
            mrRef,
            mrDate,
            costCentreNo,
            vehicleNo,
            nameOfPerson,
            purpose,
            evidenceUrl,
            generatedBy,
            approvedBy,
            idempotencyKey, // Pass the idempotency key
        }

        const grnItems: GRNItem[] = validItems.map(r => ({
            inventoryId: r.isNewItem ? undefined : r.inventoryId,
            billQty: r.billQty || 0,
            actualQty: r.actualQty,
            unitRate: r.unitRate || undefined,
            totalValue: r.totalValue || undefined,
            acCode: r.acCode || undefined,
            newItemName: r.isNewItem ? r.newItemName : undefined,
            newItemCode: r.isNewItem ? r.newItemCode : undefined,
            newItemUnit: r.isNewItem ? r.newItemUnit : undefined,
        }))

        const res = await bulkReceiveStock(projectId, headerData, grnItems)
        setLoading(false)

        if (res.success) {
            toast.success(res.message)
            setIdempotencyKey(crypto.randomUUID()) // Reset idempotency key for next form submission
            router.push(`/dashboard/projects/${projectId}/inventory`)
            router.refresh()
        } else {
            toast.error(res.message)
        }
    }

    // ─── Format Currency ───
    const formatLKR = (amount: number) => {
        if (!amount) return '-'
        return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    }

    // ─── AI Extraction Handler ───
    const handleExtract = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setExtractFileName(file.name)
        setIsExtracting(true)
        setExtractionStatus('idle')

        try {
            const fd = new FormData()
            fd.append('file', file)

            const result = await extractMinData(fd)

            if (result.success) {
                const d = result.data as MinExtraction

                // Auto-fill header fields
                if (d.min_number) setMinNumber(d.min_number)
                if (d.store_name) setStoreName(d.store_name)
                if (d.requesting_site) setRequestingSite(d.requesting_site)
                if (d.cost_code) setCostCode(d.cost_code)
                if (d.issue_date) setIssueDate(d.issue_date)
                if (d.mr_ref) setMrRef(d.mr_ref)
                if (d.mr_date) setMrDate(d.mr_date)
                if (d.cost_centre_no) setCostCentreNo(d.cost_centre_no)
                if (d.vehicle_no) setVehicleNo(d.vehicle_no)
                if (d.name_of_person) setNameOfPerson(d.name_of_person)
                if (d.purpose) setPurpose(d.purpose)
                if (d.generated_by) setGeneratedBy(d.generated_by)
                if (d.approved_by) setApprovedBy(d.approved_by)

                // Auto-fill line items
                if (d.line_items && d.line_items.length > 0) {
                    const newRows: GRNRow[] = d.line_items.map(item => {
                        // Try to match to existing inventory by name or code
                        const matched = inventoryItems.find(inv =>
                            (item.item_code && inv.item_code && inv.item_code.toLowerCase() === item.item_code.toLowerCase()) ||
                            inv.item_name.toLowerCase().includes(item.description.toLowerCase().substring(0, 15))
                        )

                        const qty = item.quantity || 0
                        const rate = item.unit_rate || 0

                        return {
                            id: Math.random().toString(36).substr(2, 9),
                            inventoryId: matched?.id || '',
                            billQty: qty,
                            actualQty: qty,
                            discrepancy: 0,
                            unitRate: rate,
                            totalValue: item.total_value || (qty * rate),
                            acCode: item.ac_code || '',
                            isNewItem: !matched,
                            newItemName: !matched ? item.description : '',
                            newItemCode: !matched ? (item.item_code || '') : '',
                            newItemUnit: !matched ? item.unit : '',
                        }
                    })
                    setRows(newRows)
                }

                setExtractionStatus('success')
                toast.success(`Extracted ${d.line_items?.length || 0} items from MIN!`)
            } else {
                setExtractionStatus('error')
                toast.error(result.error || 'Extraction failed')
            }
        } catch {
            setExtractionStatus('error')
            toast.error('Failed to process file')
        } finally {
            setIsExtracting(false)
        }
    }

    return (
        <div className="space-y-6">

            {/* ═══════════════════════════════════════════════════ */}
            {/* SMART FILL — AI Extraction                        */}
            {/* ═══════════════════════════════════════════════════ */}
            <Card className="border-2 border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                            <Sparkles className="h-4 w-4 text-indigo-600" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-800">Smart Fill</h4>
                            <p className="text-xs text-slate-500">Upload a photo of the MIN to auto-fill all fields</p>
                        </div>
                    </div>

                    <input
                        ref={extractInputRef}
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleExtract}
                        className="hidden"
                    />

                    <div
                        onClick={() => extractInputRef.current?.click()}
                        className="flex flex-col items-center justify-center py-8 px-4 rounded-lg border border-indigo-100 bg-white/60 cursor-pointer hover:bg-white/80 transition-all hover:shadow-md"
                    >
                        {isExtracting ? (
                            <>
                                <Loader2 className="h-10 w-10 text-indigo-500 animate-spin mb-3" />
                                <p className="text-sm font-medium text-indigo-700">Analyzing Material Issue Note...</p>
                                <p className="text-xs text-slate-500">Reading header fields, line items, rates...</p>
                            </>
                        ) : extractionStatus === 'success' ? (
                            <>
                                <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-3" />
                                <p className="text-sm font-medium text-emerald-700">Data Extracted Successfully!</p>
                                <p className="text-xs text-slate-500">Review all fields below, then click &quot;Save MIN Receipt&quot;</p>
                            </>
                        ) : extractionStatus === 'error' ? (
                            <>
                                <AlertCircle className="h-10 w-10 text-amber-500 mb-3" />
                                <p className="text-sm font-medium text-amber-700">Extraction Failed</p>
                                <p className="text-xs text-slate-500">Click to retry or enter manually below</p>
                            </>
                        ) : (
                            <>
                                <Upload className="h-10 w-10 text-indigo-400 mb-3" />
                                <p className="text-sm font-medium text-slate-700">Upload MIN Photo or PDF</p>
                                <p className="text-xs text-slate-500">Take a photo of the paper bill for instant data extraction</p>
                            </>
                        )}
                    </div>

                    {extractFileName && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                            <FileText className="h-3.5 w-3.5" />
                            <span className="truncate">{extractFileName}</span>
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="relative flex items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="mx-4 flex-shrink text-xs text-slate-400 uppercase">Or enter manually</span>
                <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* ═══════════════════════════════════════════════════ */}
            {/* HEADER SECTION — NWSDB MIN Format                 */}
            {/* ═══════════════════════════════════════════════════ */}
            <Card>
                <CardHeader className="pb-4">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                            <FileText className="h-4 w-4 text-indigo-600" />
                        </div>
                        <div>
                            <CardTitle>Material Issue Note (MIN) Details</CardTitle>
                            <CardDescription>Enter details from the NWSDB Material Issue Note.</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">

                    {/* Row 1: Store & Site Info */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex flex-col space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Store Name *</Label>
                            {isCreatingStore ? (
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Enter New Store Name..."
                                        value={storeName}
                                        onChange={(e) => setStoreName(e.target.value)}
                                        className="bg-blue-50 border-blue-200"
                                        autoFocus
                                    />
                                    <Button variant="ghost" size="icon" onClick={() => { setIsCreatingStore(false); setStoreName('') }}>
                                        <X className="h-4 w-4 text-muted-foreground" />
                                    </Button>
                                </div>
                            ) : (
                                <Popover open={openStore} onOpenChange={setOpenStore}>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                                            {storeName ? <span className="truncate">{storeName}</span> : <span className="text-muted-foreground">Select Store...</span>}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command>
                                            <CommandInput placeholder="Search store..." />
                                            <CommandList>
                                                <CommandGroup>
                                                    <CommandItem onSelect={() => { setIsCreatingStore(true); setOpenStore(false); setStoreName('') }} className="text-blue-600 font-medium cursor-pointer bg-blue-50/50">
                                                        <Plus className="mr-2 h-4 w-4" /> Create New Store
                                                    </CommandItem>
                                                    {PREDEFINED_STORES.map((store) => (
                                                        <CommandItem key={store} value={store} onSelect={() => { setStoreName(store); setOpenStore(false) }}>
                                                            <Check className={cn("mr-2 h-4 w-4", storeName === store ? "opacity-100" : "opacity-0")} />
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
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Requesting Site / Schema</Label>
                            <Input placeholder="e.g. OIC (Pallekelle / Kundasale)" value={requestingSite} onChange={(e) => setRequestingSite(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Cost Code</Label>
                            <Input placeholder="e.g. 04138" value={costCode} onChange={(e) => setCostCode(e.target.value)} />
                        </div>
                    </div>

                    {/* Row 2: Dates & Refs */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Issue Date *</Label>
                            <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">MR Ref</Label>
                            <Input placeholder="e.g. 4000-RSC-MR-667217" value={mrRef} onChange={(e) => setMrRef(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">MR Date</Label>
                            <Input type="date" value={mrDate} onChange={(e) => setMrDate(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Cost Centre No.</Label>
                            <Input placeholder="e.g. 04138" value={costCentreNo} onChange={(e) => setCostCentreNo(e.target.value)} />
                        </div>
                    </div>

                    {/* Row 3: MIN Number & Transport */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-red-500 uppercase tracking-wider">MIN Number *</Label>
                            <Input placeholder="e.g. 04100-2023-MIN-882" value={minNumber} onChange={(e) => setMinNumber(e.target.value)} className="border-red-200 focus:border-red-400" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Vehicle No.</Label>
                            <Input placeholder="e.g. LM1572" value={vehicleNo} onChange={(e) => setVehicleNo(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Name of Person</Label>
                            <Input placeholder="e.g. MR DARSHANA EA" value={nameOfPerson} onChange={(e) => setNameOfPerson(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Purpose</Label>
                            <Input placeholder="e.g. DIGANA GOLFROAD RSC" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
                        </div>
                    </div>

                    {/* Evidence Upload */}
                    <div className="p-4 border rounded-lg border-dashed bg-slate-50 flex items-center justify-between">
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
                            <Input type="file" accept="image/*,.pdf" className="w-[200px]" onChange={handleFileUpload} />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* ═══════════════════════════════════════════════════ */}
            {/* LINE ITEMS TABLE                                    */}
            {/* ═══════════════════════════════════════════════════ */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Received Items</CardTitle>
                    <Button variant="outline" size="sm" onClick={addRow}>
                        <Plus className="h-4 w-4 mr-2" /> Add Item
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50">
                                    <TableHead className="w-[40px] text-center">Sl.</TableHead>
                                    <TableHead className="w-[30%]">Item Description</TableHead>
                                    <TableHead className="w-[10%] text-right">Bill Qty</TableHead>
                                    <TableHead className="w-[10%] text-right">Actual Qty</TableHead>
                                    <TableHead className="w-[8%] text-center">Disc.</TableHead>
                                    <TableHead className="w-[12%] text-right">Unit Rate (Rs.)</TableHead>
                                    <TableHead className="w-[12%] text-right">Total Value (Rs.)</TableHead>
                                    <TableHead className="w-[8%]">A/C</TableHead>
                                    <TableHead className="w-[40px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((row, index) => (
                                    <TableRow key={row.id} className="align-top">
                                        {/* Sl.No */}
                                        <TableCell className="text-center font-mono text-sm text-slate-400 pt-6">
                                            {index + 1}
                                        </TableCell>

                                        {/* Item Description */}
                                        <TableCell>
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between mb-1">
                                                    <Label className="text-xs text-muted-foreground">
                                                        {row.isNewItem ? "Creating New Item" : "Select from Inventory"}
                                                    </Label>
                                                    <Button
                                                        variant="ghost" size="sm"
                                                        className={cn("h-6 text-xs px-2", row.isNewItem ? "text-slate-500" : "text-blue-600 bg-blue-50 hover:bg-blue-100")}
                                                        onClick={() => updateRow(row.id, 'isNewItem', !row.isNewItem)}
                                                    >
                                                        {row.isNewItem ? "Cancel" : (
                                                            <><PackagePlus className="w-3 h-3 mr-1" /> New Item</>
                                                        )}
                                                    </Button>
                                                </div>

                                                {row.isNewItem ? (
                                                    <div className="grid grid-cols-3 gap-2 p-2 bg-slate-50 rounded-md border border-dashed border-slate-200">
                                                        <div className="col-span-2">
                                                            <Input placeholder="Item Name" className="h-8 bg-white" value={row.newItemName} onChange={(e) => updateRow(row.id, 'newItemName', e.target.value)} />
                                                        </div>
                                                        <Input placeholder="Code" className="h-8 bg-white" value={row.newItemCode} onChange={(e) => updateRow(row.id, 'newItemCode', e.target.value)} />
                                                        <Input placeholder="Unit (e.g. Nos)" className="h-8 col-span-3 bg-white" value={row.newItemUnit} onChange={(e) => updateRow(row.id, 'newItemUnit', e.target.value)} />
                                                    </div>
                                                ) : (
                                                    <Select value={row.inventoryId} onValueChange={(val) => updateRow(row.id, 'inventoryId', val)}>
                                                        <SelectTrigger><SelectValue placeholder="Search Item..." /></SelectTrigger>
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

                                        {/* Bill Qty */}
                                        <TableCell className="pt-5">
                                            <Input type="number" min="0" step="0.01" placeholder="0" value={row.billQty || ''} onChange={(e) => updateRow(row.id, 'billQty', Number(e.target.value))} className="text-right" />
                                        </TableCell>

                                        {/* Actual Qty */}
                                        <TableCell className="pt-5">
                                            <Input type="number" min="0" step="0.01" placeholder="0" className="font-bold bg-green-50 border-green-200 text-right" value={row.actualQty || ''} onChange={(e) => updateRow(row.id, 'actualQty', Number(e.target.value))} />
                                        </TableCell>

                                        {/* Discrepancy */}
                                        <TableCell className="pt-6 text-center">
                                            {row.discrepancy > 0 && (
                                                <span className="text-red-600 font-medium text-xs">Short: {row.discrepancy}</span>
                                            )}
                                            {row.discrepancy < 0 && (
                                                <span className="text-blue-600 text-xs">+{Math.abs(row.discrepancy)}</span>
                                            )}
                                            {row.discrepancy === 0 && row.actualQty > 0 && (
                                                <span className="text-green-600 text-xs">✓</span>
                                            )}
                                        </TableCell>

                                        {/* Unit Rate */}
                                        <TableCell className="pt-5">
                                            <Input type="number" min="0" step="0.01" placeholder="0.00" value={row.unitRate || ''} onChange={(e) => updateRow(row.id, 'unitRate', Number(e.target.value))} className="text-right" />
                                        </TableCell>

                                        {/* Total Value (auto calc) */}
                                        <TableCell className="pt-6 text-right">
                                            <span className="font-mono text-sm font-semibold text-slate-700">
                                                {row.totalValue > 0 ? formatLKR(row.totalValue) : '-'}
                                            </span>
                                        </TableCell>

                                        {/* A/C Code */}
                                        <TableCell className="pt-5">
                                            <Input placeholder="A/C" className="h-9 text-xs" value={row.acCode} onChange={(e) => updateRow(row.id, 'acCode', e.target.value)} />
                                        </TableCell>

                                        {/* Delete */}
                                        <TableCell className="pt-5">
                                            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-500" onClick={() => removeRow(row.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}

                                {/* Grand Total Row */}
                                <TableRow className="bg-slate-100 border-t-2 border-slate-300">
                                    <TableCell colSpan={6} className="text-right font-bold text-slate-700 uppercase text-sm tracking-wider">
                                        Grand Total
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <span className="font-mono text-base font-bold text-indigo-700">
                                            {formatLKR(grandTotal)}
                                        </span>
                                    </TableCell>
                                    <TableCell colSpan={2}></TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {/* ═══════════════════════════════════════════════════ */}
            {/* FOOTER — Signatures & Submit                       */}
            {/* ═══════════════════════════════════════════════════ */}
            <Card>
                <CardContent className="pt-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Generated By</Label>
                            <Input placeholder="Name" value={generatedBy} onChange={(e) => setGeneratedBy(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Approved By</Label>
                            <Input placeholder="Name" value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Submit Actions */}
            <div className="flex justify-end gap-3 sticky bottom-4">
                <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
                <Button size="lg" className="bg-green-700 hover:bg-green-800" onClick={handleSubmit} disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save MIN Receipt
                </Button>
            </div>
        </div>
    )
}
