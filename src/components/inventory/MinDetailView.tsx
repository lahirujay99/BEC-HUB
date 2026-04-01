'use client'

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"

import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Printer, CheckCircle, AlertTriangle, Loader2, ArrowLeft, Truck, MapPin, User, FileText, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { updateMinStatus, deleteMin } from "@/app/dashboard/projects/[id]/inventory/actions"
import Link from "next/link"

interface LineItem {
    id: string
    sl_no: number
    item_code: string | null
    item_description: string
    unit: string
    quantity_issued: number
    quantity_received: number | null
    unit_rate: number | null
    total_value: number | null
    ac_code: string | null
    is_new_item: boolean
}

export interface MINDetail {
    id: string
    project_id: string
    min_number: string
    store_name: string | null
    requesting_site: string | null
    cost_code: string | null
    issue_date: string
    mr_ref: string | null
    mr_date: string | null
    cost_centre_no: string | null
    vehicle_no: string | null
    name_of_person: string | null
    purpose: string | null
    grand_total: number | null
    evidence_url: string | null
    status: string
    notes: string | null
    generated_by: string | null
    approved_by: string | null
    created_at: string
    profiles: { full_name: string | null } | null
    line_items: LineItem[]
}

interface Props {
    min: MINDetail
    projectId: string
}

const formatLKR = (amount: number | null) => {
    if (!amount) return '-'
    return `Rs. ${Number(amount).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function MinDetailView({ min, projectId }: Props) {
    const router = useRouter()
    const [statusLoading, setStatusLoading] = useState(false)
    const [disputeNotes, setDisputeNotes] = useState('')
    const [showDispute, setShowDispute] = useState(false)

    const handleStatusChange = async (newStatus: 'verified' | 'disputed') => {
        setStatusLoading(true)
        const res = await updateMinStatus(min.id, projectId, newStatus, newStatus === 'disputed' ? disputeNotes : undefined)
        setStatusLoading(false)

        if (res.success) {
            toast.success(res.message)
            router.refresh()
        } else {
            toast.error(res.message)
        }
    }

    const handleDelete = async () => {
        if (!confirm("Are you sure you want to delete this MIN? This will revert the inventory stock quantities and delete all associated records. This action cannot be undone.")) return

        setStatusLoading(true)
        const res = await deleteMin(min.id, projectId)
        setStatusLoading(false)

        if (res.success) {
            toast.success(res.message)
            router.push(`/dashboard/projects/${projectId}/inventory/mins`)
        } else {
            toast.error(res.message)
        }
    }

    const calcGrandTotal = min.line_items.reduce((sum, item) => sum + (Number(item.total_value) || 0), 0)

    return (
        <div className="space-y-6 pb-20 print:p-0 print:space-y-4">

            {/* Navigation & Actions (hidden on print) */}
            <div className="flex items-center justify-between print:hidden">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href={`/dashboard/projects/${projectId}/inventory/mins`}>
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Material Issue Note</h2>
                        <p className="text-slate-500 font-mono">{min.min_number}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {min.status === 'received' && (
                        <>
                            <Button onClick={() => handleStatusChange('verified')} disabled={statusLoading} className="bg-primary hover:bg-primary-hover text-primary-foreground">
                                {statusLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                Verify
                            </Button>
                            <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10" onClick={() => setShowDispute(!showDispute)}>
                                <AlertTriangle className="mr-2 h-4 w-4" /> Dispute
                            </Button>
                        </>
                    )}
                    <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive" onClick={handleDelete} disabled={statusLoading}>
                        {statusLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                        Delete
                    </Button>
                    <Button variant="outline" onClick={() => window.print()}>
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                </div>
            </div>

            {/* Dispute Notes (conditional) */}
            {showDispute && (
                <Card className="border-red-200 bg-red-50/50 print:hidden">
                    <CardContent className="pt-4 space-y-3">
                        <Textarea placeholder="Describe the issue (e.g., quantity mismatch, damaged goods)..." value={disputeNotes} onChange={(e) => setDisputeNotes(e.target.value)} />
                        <Button variant="destructive" onClick={() => handleStatusChange('disputed')} disabled={statusLoading}>
                            {statusLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Submit Dispute
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* ═══════════════════════════ */}
            {/* PRINT HEADER               */}
            {/* ═══════════════════════════ */}
            <div className="hidden print:block text-center mb-4">
                <h1 className="text-xl font-bold uppercase tracking-widest">National Water Supply & Drainage Board</h1>
                <p className="text-sm">Sri Lanka</p>
                <h2 className="text-lg font-bold mt-2 border-y-2 border-black py-1">MATERIAL ISSUE NOTE</h2>
            </div>

            {/* ═══════════════════════════ */}
            {/* HEADER INFO CARD           */}
            {/* ═══════════════════════════ */}
            <Card className="print:border-2 print:border-black print:shadow-none">
                <CardContent className="pt-6 print:pt-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-4 text-sm">
                        <InfoField label="Store Name" value={min.store_name} />
                        <InfoField label="Requesting Site/Schema" value={min.requesting_site} />
                        <InfoField label="Cost Code" value={min.cost_code} />
                        <InfoField label="Issue Date" value={min.issue_date ? format(new Date(min.issue_date), 'dd/MM/yyyy') : '-'} />
                        <InfoField label="MR Ref" value={min.mr_ref} />
                        <InfoField label="MR Date" value={min.mr_date ? format(new Date(min.mr_date), 'dd/MM/yyyy') : '-'} />
                        <InfoField label="Cost Centre No." value={min.cost_centre_no} />
                        <InfoField label="MIN Number" value={min.min_number} highlight />
                        <InfoField label="Status" value={min.status?.toUpperCase()} />
                    </div>
                    <div className="border-t mt-4 pt-4 grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-3 text-sm">
                        <div className="flex items-center gap-2 text-slate-600">
                            <Truck className="h-4 w-4 text-slate-400" />
                            <span>Vehicle: <strong className="text-slate-900">{min.vehicle_no || '-'}</strong></span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600">
                            <User className="h-4 w-4 text-slate-400" />
                            <span>Person: <strong className="text-slate-900">{min.name_of_person || '-'}</strong></span>
                        </div>
                        <div className="col-span-2 flex items-center gap-2 text-slate-600">
                            <MapPin className="h-4 w-4 text-slate-400" />
                            <span>Purpose: <strong className="text-slate-900">{min.purpose || '-'}</strong></span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* ═══════════════════════════ */}
            {/* LINE ITEMS TABLE           */}
            {/* ═══════════════════════════ */}
            <div className="border rounded-md bg-white print:border-2 print:border-black">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 print:bg-slate-200">
                            <TableHead className="w-[50px] text-center">Sl.No</TableHead>
                            <TableHead className="w-[120px]">Item Code</TableHead>
                            <TableHead>Item Description</TableHead>
                            <TableHead className="text-center">Unit</TableHead>
                            <TableHead className="text-right">Qty Issued</TableHead>
                            <TableHead className="text-right">Qty Received</TableHead>
                            <TableHead className="text-right">Unit Rate (Rs.)</TableHead>
                            <TableHead className="text-right">Total Value (Rs.)</TableHead>
                            <TableHead className="text-center">A/C</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {min.line_items.map((item) => (
                            <TableRow key={item.id} className="print:border-b print:border-slate-300">
                                <TableCell className="text-center font-mono text-sm">{item.sl_no}</TableCell>
                                <TableCell className="font-mono text-xs text-slate-600">{item.item_code || '-'}</TableCell>
                                <TableCell>
                                    <span className="font-medium text-slate-900">{item.item_description}</span>
                                    {item.is_new_item && (
                                        <Badge variant="outline" className="ml-2 text-xs badge-info">New</Badge>
                                    )}
                                </TableCell>
                                <TableCell className="text-center text-sm text-slate-600">{item.unit}</TableCell>
                                <TableCell className="text-right font-mono">{Number(item.quantity_issued).toLocaleString('en-LK', { maximumFractionDigits: 4 })}</TableCell>
                                <TableCell className="text-right font-mono font-semibold">
                                    {item.quantity_received != null ? Number(item.quantity_received).toLocaleString('en-LK', { maximumFractionDigits: 4 }) : '-'}
                                </TableCell>
                                <TableCell className="text-right font-mono text-sm">{formatLKR(item.unit_rate)}</TableCell>
                                <TableCell className="text-right font-mono font-semibold">{formatLKR(item.total_value)}</TableCell>
                                <TableCell className="text-center text-sm">{item.ac_code || '-'}</TableCell>
                            </TableRow>
                        ))}

                        {/* Grand Total */}
                        <TableRow className="bg-slate-100 border-t-2 border-slate-300 print:bg-slate-200">
                            <TableCell colSpan={7} className="text-right font-bold text-sm uppercase tracking-wider">
                                Grand Total
                            </TableCell>
                            <TableCell className="text-right font-mono text-base font-bold text-primary print:text-black">
                                {formatLKR(calcGrandTotal || Number(min.grand_total))}
                            </TableCell>
                            <TableCell></TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </div>

            {/* ═══════════════════════════ */}
            {/* FOOTER — Signatures        */}
            {/* ═══════════════════════════ */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm print:mt-16">
                <SignatureBlock label="Generated By" name={min.generated_by} />
                <SignatureBlock label="Approved By" name={min.approved_by} />
                <SignatureBlock label="Checked & Accepted" name={min.profiles?.full_name || '-'} />
                <SignatureBlock label="Security Check By" name="" />
            </div>

            {/* Evidence Link */}
            {min.evidence_url && (
                <div className="print:hidden">
                    <a href={min.evidence_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline flex items-center gap-1">
                        <FileText className="h-4 w-4" /> View Uploaded Evidence
                    </a>
                </div>
            )}
        </div>
    )
}

function InfoField({ label, value, highlight }: { label: string; value: string | null | undefined; highlight?: boolean }) {
    return (
        <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</span>
            <p className={`mt-0.5 font-medium ${highlight ? 'text-primary font-mono' : 'text-slate-900'}`}>
                {value || '-'}
            </p>
        </div>
    )
}

function SignatureBlock({ label, name }: { label: string; name: string | null | undefined }) {
    return (
        <div className="text-center">
            <div className="border-t border-black w-full pt-2 mt-8">
                <p className="font-semibold text-xs text-slate-700">{label}</p>
                {name && <p className="text-xs text-slate-500 mt-0.5">{name}</p>}
            </div>
        </div>
    )
}
