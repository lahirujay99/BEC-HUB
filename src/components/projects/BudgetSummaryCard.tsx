import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Banknote, TrendingUp, TrendingDown, ArrowRight } from "lucide-react"
import Link from "next/link"

interface BudgetSummaryCardProps {
    projectId: string
    contractValue: number
    totalPaid: number
    pendingBills: number
    totalBillsCount: number
}

const formatLKR = (amount: number) => {
    if (amount >= 1000000) {
        return `Rs. ${(amount / 1000000).toFixed(2)}M`
    }
    if (amount >= 1000) {
        return `Rs. ${(amount / 1000).toFixed(1)}K`
    }
    return `Rs. ${amount.toLocaleString()}`
}

export function BudgetSummaryCard({
    projectId,
    contractValue,
    totalPaid,
    pendingBills,
    totalBillsCount
}: BudgetSummaryCardProps) {
    const percentPaid = contractValue > 0 ? (totalPaid / contractValue) * 100 : 0
    const remaining = contractValue - totalPaid

    return (
        <Card className="overflow-hidden">
            <CardHeader className="pb-2 bg-gradient-to-r from-emerald-50 to-cyan-50">
                <CardTitle className="text-sm font-semibold text-slate-700 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        <Banknote className="h-4 w-4 text-emerald-600" />
                        Budget Overview
                    </span>
                    <Link
                        href={`/dashboard/projects/${projectId}/billing`}
                        className="text-xs text-indigo-600 hover:underline flex items-center gap-1"
                    >
                        View Bills <ArrowRight className="h-3 w-3" />
                    </Link>
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
                {/* Main Value */}
                <div className="text-center mb-4">
                    <p className="text-xs text-slate-500 mb-1">Contract Value</p>
                    <p className="text-2xl font-bold text-slate-900">{formatLKR(contractValue)}</p>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">Paid</span>
                        <span className="font-semibold text-emerald-600">{percentPaid.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-700"
                            style={{ width: `${Math.min(percentPaid, 100)}%` }}
                        />
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
                    <div className="text-center">
                        <p className="text-lg font-bold text-emerald-600">{formatLKR(totalPaid)}</p>
                        <p className="text-xs text-slate-500">Received</p>
                    </div>
                    <div className="text-center border-x border-slate-100">
                        <p className="text-lg font-bold text-amber-600">{formatLKR(pendingBills)}</p>
                        <p className="text-xs text-slate-500">Pending</p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-slate-600">{formatLKR(remaining)}</p>
                        <p className="text-xs text-slate-500">Remaining</p>
                    </div>
                </div>

                {/* Bill Count */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-center gap-2">
                    <Badge variant="outline" className="text-xs">
                        {totalBillsCount} total bills submitted
                    </Badge>
                </div>
            </CardContent>
        </Card>
    )
}
