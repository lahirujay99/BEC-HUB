"use client"

import { format } from "date-fns"
import { Printer, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount)
}

export function IpcPrintView({
    project,
    header,
    lineItems
}: {
    project: any
    header: any
    lineItems: any[]
}) {
    const grossCertified = header.gross_certified_amount || 0
    const advAmt = header.advance_recovery_amount || 0
    const retAmt = header.retention_held_amount || 0
    const othAmt = header.other_deductions_amount || 0
    const totalDeductions = advAmt + retAmt + othAmt
    const vatAmt = header.vat_amount || 0
    const netPayment = header.net_payment_due || 0

    const certifierName = header.certifier?.full_name || "______________________"

    return (
        <div className="bg-white min-h-screen">
            {/* Non-printable screen controls */}
            <div className="print:hidden p-4 bg-slate-100 border-b border-slate-200 flex justify-between items-center sticky top-0 z-10 shadow-sm">
                <Button asChild variant="outline">
                    <Link href={`/dashboard/projects/${project.id}/contract/ipc/${header.id}`}>
                        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Edit
                    </Link>
                </Button>
                <Button onClick={() => window.print()} className="bg-slate-900 hover:bg-slate-800">
                    <Printer className="w-4 h-4 mr-2" /> Print Certificate
                </Button>
            </div>

            {/* Printable A4 Container */}
            <div className="p-8 max-w-[210mm] mx-auto bg-white print:p-0">

                {/* Header Section */}
                <div className="text-center border-b-2 border-slate-900 pb-6 mb-8">
                    <h1 className="text-2xl font-bold uppercase tracking-wider mb-2">Interim Payment Certificate</h1>
                    <h2 className="text-xl font-semibold text-slate-700">{project.name}</h2>
                    <p className="text-sm text-slate-500 mt-2">Contract No: {project.contract_no || "N/A"}</p>
                </div>

                {/* Meta Information Sheet */}
                <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
                    <div>
                        <table className="w-full">
                            <tbody>
                                <tr>
                                    <td className="font-semibold py-1 w-32">IPC Number:</td>
                                    <td>{String(header.ipc_number).padStart(2, '0')}</td>
                                </tr>
                                <tr>
                                    <td className="font-semibold py-1">Period Start:</td>
                                    <td>{format(new Date(header.period_start), 'MMMM dd, yyyy')}</td>
                                </tr>
                                <tr>
                                    <td className="font-semibold py-1">Period End:</td>
                                    <td>{format(new Date(header.period_end), 'MMMM dd, yyyy')}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div>
                        <table className="w-full">
                            <tbody>
                                <tr>
                                    <td className="font-semibold py-1 w-32">Project Client:</td>
                                    <td>{project.client_division || "N/A"}</td>
                                </tr>
                                <tr>
                                    <td className="font-semibold py-1">Location:</td>
                                    <td>{project.location || "N/A"}</td>
                                </tr>
                                <tr>
                                    <td className="font-semibold py-1">Status:</td>
                                    <td className="font-bold">{header.status.toUpperCase()}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Itemized Snapshot (For large BOQs, usually just summaries are printed. We show only certified items) */}
                <div className="mb-8">
                    <h3 className="font-bold uppercase border-b border-slate-300 pb-2 mb-4">Certified Work Summary</h3>
                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr className="border-b-2 border-slate-800">
                                <th className="py-2 text-left">Item Code</th>
                                <th className="py-2 text-left">Description</th>
                                <th className="py-2 text-center">UoM</th>
                                <th className="py-2 text-right">Certified Qty</th>
                                <th className="py-2 text-right">Rate (LKR)</th>
                                <th className="py-2 text-right">Value (LKR)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lineItems.filter(l => l.certified_qty > 0).map(item => {
                                const node = item.contract_boq_nodes
                                const val = item.certified_qty * node.baseline_rate_lkr
                                return (
                                    <tr key={item.id} className="border-b border-slate-200">
                                        <td className="py-2">{node.cesmm3_code || '-'}</td>
                                        <td className="py-2 pr-4">{node.description}</td>
                                        <td className="py-2 text-center">{node.uom}</td>
                                        <td className="py-2 text-right font-medium">{item.certified_qty}</td>
                                        <td className="py-2 text-right">{formatLKR(node.baseline_rate_lkr)}</td>
                                        <td className="py-2 text-right">{formatLKR(val)}</td>
                                    </tr>
                                )
                            })}
                            {lineItems.filter(l => l.certified_qty > 0).length === 0 && (
                                <tr><td colSpan={6} className="py-4 text-center italic text-slate-500">No items certified in this period.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Financial Math */}
                <div className="flex justify-end mb-16">
                    <div className="w-1/2">
                        <table className="w-full text-sm">
                            <tbody>
                                <tr>
                                    <td className="font-semibold py-1">Gross Certified Amount</td>
                                    <td className="text-right py-1">LKR {formatLKR(grossCertified)}</td>
                                </tr>
                                <tr><td colSpan={2} className="border-b border-slate-200 py-2"></td></tr>
                                <tr>
                                    <td className="py-1 pt-4 text-slate-600">Less: Advance Recovery</td>
                                    <td className="text-right py-1 pt-4">- LKR {formatLKR(advAmt)}</td>
                                </tr>
                                <tr>
                                    <td className="py-1 text-slate-600">Less: Retention Held</td>
                                    <td className="text-right py-1">- LKR {formatLKR(retAmt)}</td>
                                </tr>
                                <tr>
                                    <td className="py-1 text-slate-600">Less: Other Deductions</td>
                                    <td className="text-right py-1">- LKR {formatLKR(othAmt)}</td>
                                </tr>
                                <tr className="font-semibold text-rose-800">
                                    <td className="py-1">Total Deductions</td>
                                    <td className="text-right py-1">- LKR {formatLKR(totalDeductions)}</td>
                                </tr>
                                <tr><td colSpan={2} className="border-b border-slate-200 py-2"></td></tr>
                                <tr>
                                    <td className="font-semibold py-1 pt-4">Subtotal</td>
                                    <td className="text-right py-1 pt-4">LKR {formatLKR(grossCertified - totalDeductions)}</td>
                                </tr>
                                <tr>
                                    <td className="py-1 text-slate-600">Add: VAT (18%)</td>
                                    <td className="text-right py-1">+ LKR {formatLKR(vatAmt)}</td>
                                </tr>
                                <tr><td colSpan={2} className="border-b-2 border-slate-800 py-2"></td></tr>
                                <tr className="font-bold text-lg">
                                    <td className="py-2 pt-4">Net Payment Due</td>
                                    <td className="text-right py-2 pt-4">LKR {formatLKR(netPayment)}</td>
                                </tr>
                                <tr><td colSpan={2} className="border-b-4 border-double border-slate-800 py-1"></td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-3 gap-8 mt-24 text-center text-sm">
                    <div>
                        <div className="border-t border-slate-400 pt-2 font-semibold">Contractor Representative</div>
                        <div className="text-slate-500 mt-1">Date: ____/____/20__</div>
                    </div>
                    <div>
                        <div className="border-t border-slate-400 pt-2 font-semibold">Consultant / Engineer</div>
                        <div className="text-slate-500 mt-1">{header.status === 'Draft' ? 'Draft Version - Unsigned' : certifierName}</div>
                        <div className="text-slate-500 mt-1">Date: {header.certified_at ? format(new Date(header.certified_at), 'dd/MM/yyyy') : '____/____/20__'}</div>
                    </div>
                    <div>
                        <div className="border-t border-slate-400 pt-2 font-semibold">Client Approval</div>
                        <div className="text-slate-500 mt-1">Date: ____/____/20__</div>
                    </div>
                </div>

            </div>
        </div>
    )
}
