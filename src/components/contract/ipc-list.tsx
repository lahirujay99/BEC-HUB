"use client"

import { useState } from "react"
import { Plus, FileText, CheckCircle2, CopyCheck, FileSpreadsheet, Send, ArrowRight, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { IpcFormModal } from "./ipc-form-modal"
import { updateIpcStatusAction } from "@/lib/actions/ipc-billing"
import { toast } from "sonner"
import Link from "next/link"

const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount)
}

export function IpcList({
    ipcs,
    projectId,
    totalContractValue,
    vatRatePct,
    retentionRatePerIpc,
    retentionCeilingPct,
    userRole
}: {
    ipcs: any[]
    projectId: string
    totalContractValue?: number
    vatRatePct?: number
    retentionRatePerIpc?: number
    retentionCeilingPct?: number
    userRole?: string
}) {
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [filter, setFilter] = useState<string>("All")

    const filteredIpcs = filter === "All"
        ? ipcs
        : ipcs.filter(v => v.status === filter)

    const handleStatusChange = async (ipcId: string, status: "Submitted" | "Certified" | "Paid" | "Awaiting_CEO") => {
        const result = await updateIpcStatusAction(projectId, ipcId, { status })
        if (result.success) {
            toast.success(`IPC status updated to ${status}`)
        } else {
            toast.error(result.error)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'Certified':
                return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100"><CheckCircle2 className="w-3 h-3 mr-1" /> Certified</Badge>
            case 'Paid':
                return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100"><CopyCheck className="w-3 h-3 mr-1" /> Paid</Badge>
            case 'Submitted':
                return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100"><Send className="w-3 h-3 mr-1" /> Submitted</Badge>
            case 'Awaiting_CEO':
                return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100"><Clock className="w-3 h-3 mr-1" /> Awaiting CEO</Badge>
            default:
                return <Badge className="bg-slate-100 text-slate-800 hover:bg-slate-100 text-xs">Draft</Badge>
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
                <div className="flex gap-2">
                    {['All', 'Draft', 'Submitted', 'Certified', 'Paid', 'Awaiting_CEO'].map(status => (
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
                    Create New IPC
                </Button>
            </div>

            <div className="bg-white border text-sm border-slate-200 rounded-lg shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="p-3 text-slate-600 font-semibold w-24">IPC No.</th>
                            <th className="p-3 text-slate-600 font-semibold">Period Start</th>
                            <th className="p-3 text-slate-600 font-semibold">Period End</th>
                            <th className="p-3 text-slate-600 font-semibold text-right">Net Payment (LKR)</th>
                            <th className="p-3 text-slate-600 font-semibold text-center w-32">Status</th>
                            <th className="p-3 text-slate-600 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredIpcs.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="p-8 text-center text-slate-500">
                                    <FileSpreadsheet className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                                    No Payment Certificates found.
                                </td>
                            </tr>
                        ) : filteredIpcs.map(ipc => (
                            <tr key={ipc.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                <td className="p-3 font-semibold text-slate-900">IPC {String(ipc.ipc_number).padStart(2, '0')}</td>
                                <td className="p-3 text-slate-700">{format(new Date(ipc.period_start), 'MMM dd, yyyy')}</td>
                                <td className="p-3 text-slate-700">{format(new Date(ipc.period_end), 'MMM dd, yyyy')}</td>
                                <td className="p-3 text-right">
                                    <span className="font-semibold text-slate-800">
                                        {ipc.net_payment_due ? formatLKR(ipc.net_payment_due) : '—'}
                                    </span>
                                </td>
                                <td className="p-3 text-center">
                                    {getStatusBadge(ipc.status)}
                                </td>
                                <td className="p-3 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {ipc.status === 'Draft' && (
                                            <Button size="sm" variant="outline" onClick={() => handleStatusChange(ipc.id, 'Submitted')} className="h-8 text-xs">
                                                Submit
                                            </Button>
                                        )}
                                        {ipc.status === 'Submitted' && (
                                            <>
                                              {userRole === 'super_admin' && (
                                                <Button size="sm" variant="outline" onClick={() => handleStatusChange(ipc.id, 'Awaiting_CEO')} className="h-8 text-xs text-purple-600 border-purple-200 hover:bg-purple-50">
                                                    Escalate to CEO
                                                </Button>
                                              )}
                                              {(userRole === 'super_admin' || userRole === 'executive') && (
                                                <Button size="sm" variant="default" onClick={() => handleStatusChange(ipc.id, 'Certified')} className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700">
                                                    Certify
                                                </Button>
                                              )}
                                            </>
                                        )}
                                        {ipc.status === 'Awaiting_CEO' && userRole === 'executive' && (
                                            <Button size="sm" variant="default" onClick={() => handleStatusChange(ipc.id, 'Certified')} className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700">
                                                Certify
                                            </Button>
                                        )}
                                        {ipc.status === 'Certified' && (userRole === 'super_admin' || userRole === 'executive') && (
                                            <Button size="sm" variant="default" onClick={() => handleStatusChange(ipc.id, 'Paid')} className="h-8 text-xs bg-blue-600 hover:bg-blue-700">
                                                Mark Paid
                                            </Button>
                                        )}
                                        <Button asChild size="sm" variant="ghost" className="h-8 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50">
                                            <Link href={`/dashboard/projects/${projectId}/contract/ipc/${ipc.id}`}>
                                                View / Edit
                                                <ArrowRight className="w-3 h-3 ml-1" />
                                            </Link>
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <IpcFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                projectId={projectId}
                nextIpcNumber={ipcs.length > 0 ? Math.max(...ipcs.map(i => i.ipc_number)) + 1 : 1}
            />
        </div>
    )
}
