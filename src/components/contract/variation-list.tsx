"use client"

import { useState } from "react"
import { format } from "date-fns"
import { Plus, MoreHorizontal, FileText, CheckCircle2, XCircle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { VariationFormModal } from "./variation-form-modal"
import { deleteDraftVariationAction, updateVariationStatusAction } from "@/lib/actions/variations"
import { toast } from "sonner"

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

export function VariationList({
    variations,
    boqNodes,
    projectId,
    userRole,
    currentUserId
}: {
    variations: any[]
    boqNodes: any[]
    projectId: string
    userRole?: string
    currentUserId?: string
}) {
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [filter, setFilter] = useState<string>("All")

    const filteredVariations = filter === "All"
        ? variations
        : variations.filter(v => v.status === filter)

    const handleDelete = async (variationId: string) => {
        if (!confirm("Are you sure you want to delete this draft variation?")) return

        const result = await deleteDraftVariationAction(projectId, variationId)
        if (result.success) {
            toast.success("Variation draft deleted.")
        } else {
            toast.error(result.error)
        }
    }

    const handleStatusChange = async (variationId: string, status: "Pending" | "Approved" | "Rejected" | "Awaiting_CEO") => {
        const payload: any = { status }
        if (status === "Rejected") {
            const reason = prompt("Reason for rejection:")
            if (reason === null) return // Cancelled
            payload.rejection_reason = reason
        }

        const result = await updateVariationStatusAction(projectId, variationId, payload)
        if (result.success) {
            toast.success(`Variation status updated to ${status}`)
        } else {
            toast.error(result.error)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'Approved':
                return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100"><CheckCircle2 className="w-3 h-3 mr-1" /> Approved</Badge>
            case 'Rejected':
                return <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100"><XCircle className="w-3 h-3 mr-1" /> Rejected</Badge>
            case 'Pending':
                return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>
            case 'Awaiting_CEO':
                return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100"><Clock className="w-3 h-3 mr-1" /> Awaiting CEO</Badge>
            default:
                return <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100 text-xs">Draft</Badge>
        }
    }

    const getTypeBadge = (type: string) => {
        switch (type) {
            case 'EWO':
                return <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-1 rounded">EWO (Extra)</span>
            case 'OMISSION':
                return <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-1 rounded">OMISSION</span>
            case 'SSR':
                return <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded">SSR (New Rate)</span>
            default:
                return type
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
                <div className="flex gap-2">
                    {['All', 'Draft', 'Pending', 'Approved', 'Rejected', 'Awaiting_CEO'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition ${filter === status ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
                <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Variation
                </Button>
            </div>

            <div className="bg-white border text-sm border-slate-200 rounded-lg shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="p-3 text-slate-600 font-semibold w-24">Ref No.</th>
                            <th className="p-3 text-slate-600 font-semibold w-24">Type</th>
                            <th className="p-3 text-slate-600 font-semibold">Description & Target Item</th>
                            <th className="p-3 text-slate-600 font-semibold text-right">Qty +/-</th>
                            <th className="p-3 text-slate-600 font-semibold text-right">Financial Effect</th>
                            <th className="p-3 text-slate-600 font-semibold text-center w-32">Status</th>
                            <th className="p-3 text-slate-600 font-semibold text-right w-16"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredVariations.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="p-8 text-center text-slate-500">
                                    <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                                    No variations found.
                                </td>
                            </tr>
                        ) : filteredVariations.map(variation => (
                            <tr key={variation.id} className="border-b border-slate-100 hover:bg-slate-50">
                                <td className="p-3 font-medium text-slate-900">{variation.reference_no}</td>
                                <td className="p-3">{getTypeBadge(variation.variation_type)}</td>
                                <td className="p-3">
                                    <div className="flex items-center gap-2">
                                        <p className="font-medium text-slate-800">{variation.description}</p>
                                        {variation.variation_type === 'SSR' && (
                                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wide">
                                                New Item
                                            </span>
                                        )}
                                    </div>
                                    {variation.variation_type === 'SSR' ? (
                                        <p className="text-xs text-slate-500 mt-0.5" title="Unit of Measure">
                                            UOM: <span className="font-semibold text-slate-700">{variation.uom || '-'}</span>
                                        </p>
                                    ) : variation.boq_node ? (
                                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                                            Target: {variation.boq_node.description}
                                        </p>
                                    ) : (
                                        <p className="text-[10px] text-slate-400 mt-0.5 italic">
                                            Missing target link
                                        </p>
                                    )}
                                </td>
                                <td className="p-3 text-right">
                                    <span className={`font-medium ${variation.qty_delta > 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                                        {variation.qty_delta > 0 ? '+' : ''}{formatQty(variation.qty_delta)}
                                    </span>
                                </td>
                                <td className="p-3 text-right">
                                    {(() => {
                                        if (variation.amount_override_lkr != null) {
                                            return <span className="font-semibold text-slate-900">LKR {formatLKR(variation.amount_override_lkr)}</span>;
                                        }
                                        
                                        const rate = variation.variation_type === 'SSR' 
                                            ? variation.rate_override_lkr 
                                            : variation.boq_node?.baseline_rate_lkr;
                                            
                                        if (rate != null) {
                                            const effect = variation.qty_delta * rate;
                                            return (
                                                <div className="flex flex-col items-end">
                                                    <span className={`font-semibold ${effect > 0 ? 'text-indigo-700' : effect < 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                                                        {effect > 0 ? '+' : ''}LKR {formatLKR(effect)}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">
                                                        @ LKR {formatLKR(rate)}/u
                                                    </span>
                                                </div>
                                            );
                                        }
                                        
                                        return <span className="text-slate-400 text-xs italic">Missing BOQ target</span>;
                                    })()}
                                </td>
                                <td className="p-3 text-center">
                                    {getStatusBadge(variation.status)}
                                </td>
                                <td className="p-3 text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-8 w-8 p-0">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            {variation.status === 'Draft' && variation.created_by === currentUserId && (
                                                <>
                                                    <DropdownMenuItem onClick={() => handleStatusChange(variation.id, 'Pending')}>
                                                        Submit for Approval
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDelete(variation.id)} className="text-red-600">
                                                        Delete Draft
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                            {variation.status === 'Pending' && (
                                                <>
                                                    {userRole === 'super_admin' && (
                                                        <DropdownMenuItem onClick={() => handleStatusChange(variation.id, 'Awaiting_CEO')} className="text-purple-600">
                                                            Escalate to CEO
                                                        </DropdownMenuItem>
                                                    )}
                                                    {(userRole === 'super_admin' || userRole === 'executive') && String(variation.created_by) !== String(currentUserId) && (
                                                        <>
                                                            <DropdownMenuItem onClick={() => handleStatusChange(variation.id, 'Approved')}>
                                                                Approve Variation
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleStatusChange(variation.id, 'Rejected')} className="text-red-600">
                                                                Reject Variation
                                                            </DropdownMenuItem>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                            {variation.status === 'Awaiting_CEO' && userRole === 'executive' && (
                                                <>
                                                    <DropdownMenuItem onClick={() => handleStatusChange(variation.id, 'Approved')}>
                                                        Approve Variation
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleStatusChange(variation.id, 'Rejected')} className="text-red-600">
                                                        Reject Variation
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <VariationFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                projectId={projectId}
                boqNodes={boqNodes.map(n => ({ ...n, is_header: !n.is_leaf }))}
            />
        </div>
    )
}
