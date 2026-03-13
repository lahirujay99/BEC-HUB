"use client"

import { useState } from "react"
import { format } from "date-fns"
import { CheckCircle2, Lock, Save, Send, ShieldAlert, Printer, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { updateIpcClaimAction, certifyIpcLineItemAction, updateIpcStatusAction } from "@/lib/actions/ipc-billing"
import { IpcFinancialsSettings } from "./ipc-financials-settings"

const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount)
}

export function IpcDetailView({
    header,
    lineItems,
    projectId,
    projectFinancials
}: {
    header: any;
    lineItems: any[];
    projectId: string;
    projectFinancials?: any;
}) {
    // Local state to track editing values before saving
    const [editableLines, setEditableLines] = useState<Record<string, { claims: string, certs: string }>>(
        lineItems.reduce((acc, curr) => {
            const isProv = curr.contract_boq_nodes?.is_provisional;
            acc[curr.id] = {
                claims: (isProv ? curr.claimed_amount : curr.claimed_qty)?.toString() || "0",
                certs: (isProv ? curr.certified_amount : curr.certified_qty)?.toString() || "0"
            }
            return acc
        }, {} as Record<string, { claims: string, certs: string }>)
    )
    const [isSaving, setIsSaving] = useState(false)

    // Derived states
    const isDraft = header.status === 'Draft'
    const isSubmitted = header.status === 'Submitted'
    const isLocked = header.status === 'Certified' || header.status === 'Paid'

    const grossCertifiedAmount = lineItems.reduce((sum, item) => {
        const node = item.contract_boq_nodes;
        const certVal = parseFloat(editableLines[item.id]?.certs) || 0;
        if (node.is_provisional) return sum + certVal;
        return sum + (certVal * node.baseline_rate_lkr)
    }, 0)

    const handleLineChange = (lineId: string, field: 'claims' | 'certs', value: string) => {
        setEditableLines(prev => ({
            ...prev,
            [lineId]: {
                ...prev[lineId],
                [field]: value
            }
        }))
    }

    const saveClaim = async (lineId: string) => {
        const item = lineItems.find(l => l.id === lineId);
        const val = parseFloat(editableLines[lineId].claims) || 0;
        const payload = item.contract_boq_nodes.is_provisional ? { claimed_amount: val, claimed_qty: 0 } : { claimed_qty: val };
        const result = await updateIpcClaimAction(projectId, lineId, payload)
        if (result.success) {
            toast.success("Claimed quantity saved.")
        } else {
            toast.error(result.error)
        }
    }

    const saveCert = async (lineId: string) => {
        const item = lineItems.find(l => l.id === lineId);
        const val = parseFloat(editableLines[lineId].certs) || 0;
        const payload = item.contract_boq_nodes.is_provisional ? { certified_amount: val, certified_qty: 0 } : { certified_qty: val };
        const result = await certifyIpcLineItemAction(projectId, lineId, payload)
        if (result.success) {
            toast.success("Certified quantity saved.")
        } else {
            toast.error(result.error)
            // Revert on error
            setEditableLines(prev => {
                const item = lineItems.find(l => l.id === lineId);
                const prevVal = item.contract_boq_nodes.is_provisional ? item.certified_amount : item.certified_qty;
                return {
                    ...prev,
                    [lineId]: { ...prev[lineId], certs: prevVal?.toString() || "0" }
                }
            })
        }
    }

    const handleStatusTransition = async (status: "Submitted" | "Certified") => {
        if (!confirm(`Are you sure you want to mark this IPC as ${status}?`)) return

        setIsSaving(true)
        const result = await updateIpcStatusAction(projectId, header.id, { status })
        if (result.success) {
            toast.success(`IPC marked as ${status}.`)
        } else {
            toast.error(result.error)
        }
        setIsSaving(false)
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="col-span-2">
                    <CardHeader className="pb-3 border-b border-slate-100">
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-lg">IPC Details</CardTitle>
                            {header.status === 'Certified' && (
                                <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100"><CheckCircle2 className="w-3 h-3 mr-1" /> Certified</Badge>
                            )}
                            {header.status === 'Paid' && (
                                <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100"><CheckCircle2 className="w-3 h-3 mr-1" /> Paid</Badge>
                            )}
                            {header.status === 'Draft' && <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100">Draft</Badge>}
                            {header.status === 'Submitted' && <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Submitted</Badge>}

                            <Button asChild variant="outline" size="sm" className="h-8">
                                <Link href={`/dashboard/projects/${projectId}/contract/ipc/${header.id}/summary`}>
                                    <Printer className="w-4 h-4 mr-2" />
                                    Print Document
                                </Link>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-4 grid sm:grid-cols-3 gap-4">
                        <div>
                            <p className="text-sm text-slate-500 mb-1">Period Start</p>
                            <p className="font-medium text-slate-900">{format(new Date(header.period_start), 'MMM dd, yyyy')}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 mb-1">Period End</p>
                            <p className="font-medium text-slate-900">{format(new Date(header.period_end), 'MMM dd, yyyy')}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 mb-1">Total Base Value</p>
                            <p className="font-semibold text-slate-900">
                                LKR {formatLKR(lineItems.reduce((sum, item) => {
                                    const node = item.contract_boq_nodes;
                                    return sum + (node.is_provisional ? (node.provisional_amount || 0) : (node.baseline_qty * node.baseline_rate_lkr));
                                }, 0))}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-slate-50 border-slate-200">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center">
                            <ShieldAlert className="w-4 h-4 mr-2 text-slate-500" />
                            Workflow Actions
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {isLocked ? (
                            <div className="flex items-center text-sm text-slate-600 bg-slate-100 p-3 rounded-md">
                                <Lock className="w-4 h-4 mr-2" />
                                This IPC is locked and cannot be edited.
                            </div>
                        ) : (
                            <>
                                {isDraft && (
                                    <Button
                                        className="w-full bg-indigo-600 hover:bg-indigo-700"
                                        onClick={() => handleStatusTransition('Submitted')}
                                        disabled={isSaving}
                                    >
                                        <Send className="w-4 h-4 mr-2" />
                                        Submit for Certification
                                    </Button>
                                )}
                                {isSubmitted && (
                                    <Button
                                        className="w-full bg-emerald-600 hover:bg-emerald-700"
                                        onClick={() => handleStatusTransition('Certified')}
                                        disabled={isSaving}
                                    >
                                        <CheckCircle2 className="w-4 h-4 mr-2" />
                                        Approve & Certify
                                    </Button>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            <div className="bg-white border text-sm border-slate-200 rounded-lg shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="p-3 text-slate-600 font-semibold w-24">Item Code</th>
                            <th className="p-3 text-slate-600 font-semibold">Description</th>
                            <th className="p-3 text-slate-600 font-semibold text-center w-20">UoM</th>
                            <th className="p-3 text-slate-600 font-semibold text-right w-32 border-l border-slate-200 bg-slate-100">
                                <div className="flex items-center justify-end gap-1" title="Values auto-filled from Daily Logs">
                                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                                    Claim (Qty/Amt)
                                </div>
                            </th>
                            <th className="p-3 text-slate-600 font-semibold text-right w-32 border-l border-slate-200 bg-indigo-50">Cert (Qty/Amt)</th>
                            <th className="p-3 text-slate-600 font-semibold text-right w-32">Cert. Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lineItems.map(item => {
                            const node = item.contract_boq_nodes
                            const certValue = node.is_provisional
                                ? (parseFloat(editableLines[item.id]?.certs) || 0)
                                : (parseFloat(editableLines[item.id]?.certs) || 0) * node.baseline_rate_lkr

                            return (
                                <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                    <td className="p-3 font-medium text-slate-900">
                                        {node.cesmm3_code || '-'}
                                        {node.is_provisional && <Badge variant="secondary" className="ml-2 text-[10px] uppercase">Prov</Badge>}
                                    </td>
                                    <td className="p-3 text-slate-700 max-w-[300px] truncate" title={node.description}>
                                        {node.description}
                                    </td>
                                    <td className="p-3 text-center text-slate-500">{node.is_provisional ? 'Sum' : node.uom}</td>
                                    <td className="p-3 text-right text-slate-700">{node.is_provisional ? '-' : formatLKR(node.baseline_rate_lkr)}</td>

                                    {/* Claim Column (Editable in Draft) */}
                                    <td className="p-3 border-l border-slate-200 bg-slate-50/50">
                                        <div className="flex items-center justify-end gap-1">
                                            {isDraft ? (
                                                <>
                                                    <Input
                                                        type="number"
                                                        step="any"
                                                        className="w-24 h-8 text-right px-2"
                                                        value={editableLines[item.id]?.claims ?? ''}
                                                        onChange={e => handleLineChange(item.id, 'claims', e.target.value)}
                                                        onBlur={() => saveClaim(item.id)}
                                                    />
                                                </>
                                            ) : (
                                                <span className="font-medium text-slate-700 pr-2">
                                                    {node.is_provisional ? formatLKR(item.claimed_amount || 0) : item.claimed_qty}
                                                </span>
                                            )}
                                        </div>
                                    </td>

                                    {/* Cert Column (Editable in Submitted) */}
                                    <td className="p-3 border-l border-slate-200 bg-indigo-50/30">
                                        <div className="flex items-center justify-end gap-1">
                                            {isSubmitted ? (
                                                <>
                                                    <Input
                                                        type="number"
                                                        step="any"
                                                        className="w-24 h-8 text-right px-2 border-indigo-200 focus-visible:ring-indigo-500"
                                                        value={editableLines[item.id]?.certs ?? ''}
                                                        onChange={e => handleLineChange(item.id, 'certs', e.target.value)}
                                                        onBlur={() => saveCert(item.id)}
                                                    />
                                                </>
                                            ) : (
                                                <span className={`font-semibold pr-2 ${certValue > 0 ? 'text-indigo-700' : 'text-slate-400'}`}>
                                                    {node.is_provisional ? formatLKR(item.certified_amount || 0) : item.certified_qty}
                                                </span>
                                            )}
                                        </div>
                                    </td>

                                    <td className="p-3 text-right font-semibold text-slate-800">
                                        {certValue > 0 ? formatLKR(certValue) : '-'}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                    <tfoot className="bg-slate-50 font-semibold border-t-2 border-slate-200">
                        <tr>
                            <td colSpan={6} className="p-4 text-right">Total Certified For This Period:</td>
                            <td className="p-4 text-right text-indigo-700">
                                LKR {formatLKR(grossCertifiedAmount)}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div className="lg:col-start-2">
                    <IpcFinancialsSettings
                        header={header}
                        grossCertifiedAmount={grossCertifiedAmount}
                        projectId={projectId}
                        totalContractValue={projectFinancials?.totalContractValue || lineItems.reduce((sum, item) => {
                            const node = item.contract_boq_nodes;
                            return sum + (node.is_provisional ? (node.provisional_amount || 0) : (node.baseline_qty * node.baseline_rate_lkr));
                        }, 0)}
                        previousRetentionTotal={header.previous_retention_total || 0}
                        vatRatePct={projectFinancials?.vatRatePct}
                    />
                </div>
            </div>
        </div>
    )
}
