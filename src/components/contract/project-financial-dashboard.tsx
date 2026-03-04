"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BarChart3, TrendingUp, PiggyBank, ArrowDownToLine, Receipt } from "lucide-react"

const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount)
}

export function ProjectFinancialDashboard({
    totalContractValue,
    ipcs
}: {
    totalContractValue: number,
    ipcs: any[]
}) {
    // Only count Certified and Paid IPCs for cumulative metrics
    const approvedIpcs = ipcs.filter(ipc => ipc.status === 'Certified' || ipc.status === 'Paid')

    const totalGrossCertified = approvedIpcs.reduce((sum, ipc) => sum + (ipc.gross_certified_amount || 0), 0)
    const totalRetentionHeld = approvedIpcs.reduce((sum, ipc) => sum + (ipc.retention_held_amount || 0), 0)
    const totalAdvanceRecovered = approvedIpcs.reduce((sum, ipc) => sum + (ipc.advance_recovery_amount || 0), 0)
    const totalVAT = approvedIpcs.reduce((sum, ipc) => sum + (ipc.vat_amount || 0), 0)
    const totalNetPayment = approvedIpcs.reduce((sum, ipc) => sum + (ipc.net_payment_due || 0), 0)

    const percentCertified = totalContractValue > 0 ? (totalGrossCertified / totalContractValue) * 100 : 0
    const remainingToCertify = totalContractValue - totalGrossCertified

    return (
        <Card className="border-slate-200">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold text-slate-800 flex items-center">
                    <BarChart3 className="w-5 h-5 mr-2 text-indigo-600" />
                    Project Financial Output
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-8">
                {/* Top Level Metric */}
                <div>
                    <div className="flex justify-between items-end mb-2">
                        <div>
                            <p className="text-sm font-medium text-slate-500 mb-1">Cumulative Certified (Gross)</p>
                            <p className="text-2xl font-bold text-slate-900">LKR {formatLKR(totalGrossCertified)}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-medium text-slate-500 mb-1">Total Contract Value</p>
                            <p className="text-lg font-semibold text-slate-700">LKR {formatLKR(totalContractValue)}</p>
                        </div>
                    </div>
                    <Progress value={percentCertified} className="h-3 bg-slate-100" />
                    <div className="flex justify-between items-center mt-2 text-xs font-semibold text-slate-500">
                        <span className="text-indigo-600">{percentCertified.toFixed(1)}% Completed</span>
                        <span>Remaining: LKR {formatLKR(Math.max(0, remainingToCertify))}</span>
                    </div>
                </div>

                {/* Grid of Summary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-blue-100 rounded-md text-blue-700">
                                <Receipt className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-slate-600">Total Net Paid</span>
                        </div>
                        <p className="text-lg font-bold text-slate-800">LKR {formatLKR(totalNetPayment)}</p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-orange-100 rounded-md text-orange-700">
                                <PiggyBank className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-slate-600">Retention Held</span>
                        </div>
                        <p className="text-lg font-bold text-slate-800">LKR {formatLKR(totalRetentionHeld)}</p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-rose-100 rounded-md text-rose-700">
                                <ArrowDownToLine className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-slate-600">Advance Rec.</span>
                        </div>
                        <p className="text-lg font-bold text-slate-800">LKR {formatLKR(totalAdvanceRecovered)}</p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-emerald-100 rounded-md text-emerald-700">
                                <TrendingUp className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-slate-600">VAT Generated</span>
                        </div>
                        <p className="text-lg font-bold text-slate-800">LKR {formatLKR(totalVAT)}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
