"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { toast } from "sonner"
import { Wallet, Calculator, AlertCircle, Loader2, Save } from "lucide-react"
import { updateIpcFinancialsAction } from "@/lib/actions/ipc-billing"

const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'decimal',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount)
}

export function IpcFinancialsSettings({
    header,
    grossCertifiedAmount,
    projectId,
    totalContractValue,
    previousRetentionTotal,
    vatRatePct = 18
}: {
    header: any,
    grossCertifiedAmount: number,
    projectId: string,
    totalContractValue: number,
    previousRetentionTotal: number,
    vatRatePct?: number
}) {
    const isLocked = header.status === 'Certified' || header.status === 'Paid'

    const [isSaving, setIsSaving] = useState(false)
    const [advanceRecovery, setAdvanceRecovery] = useState(header.advance_recovery_amount?.toString() || "0")
    const [retentionHeld, setRetentionHeld] = useState(header.retention_held_amount?.toString() || "0")
    const [otherDeductions, setOtherDeductions] = useState(header.other_deductions_amount?.toString() || "0")

    // Real-time calculation preview
    const advAmt = parseFloat(advanceRecovery) || 0
    const retAmt = parseFloat(retentionHeld) || 0
    const othAmt = parseFloat(otherDeductions) || 0

    const totalDeductions = advAmt + retAmt + othAmt
    const pVat = grossCertifiedAmount * (vatRatePct / 100)
    const pWithheld = pVat / 3
    const pNet = (grossCertifiedAmount - totalDeductions) + (pVat - pWithheld)

    const isDirty = (
        parseFloat(advanceRecovery) !== (header.advance_recovery_amount || 0) ||
        parseFloat(retentionHeld) !== (header.retention_held_amount || 0) ||
        parseFloat(otherDeductions) !== (header.other_deductions_amount || 0)
    )

    const handleSave = async () => {
        setIsSaving(true)
        const result = await updateIpcFinancialsAction(projectId, header.id, {
            advance_recovery_amount: advAmt,
            retention_held_amount: retAmt,
            other_deductions_amount: othAmt
        })

        if (result.success) {
            toast.success("Financial deductions saved.")
        } else {
            toast.error(result.error)
        }
        setIsSaving(false)
    }

    return (
        <Card className="h-full border-slate-200 shadow-sm flex flex-col">
            <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
                <CardTitle className="text-base font-semibold flex items-center text-slate-800">
                    <Wallet className="w-4 h-4 mr-2 text-primary" />
                    Financial Summary & Deductions
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6 flex-1">
                <div className="flex justify-between items-center text-sm font-medium">
                    <span className="text-slate-600">Gross Certified Amount:</span>
                    <span className="text-slate-900 text-base">LKR {formatLKR(grossCertifiedAmount)}</span>
                </div>

                <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-4">
                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-200">
                        <Calculator className="w-4 h-4 text-slate-500" />
                        <span className="text-sm font-semibold text-slate-700">Deductions</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 items-center">
                        <Label className="text-slate-600 text-sm font-normal">Advance Recovery</Label>
                        <div className="relative">
                            <span className="absolute left-3 top-2.5 text-slate-400 text-sm">LKR</span>
                            <Input
                                type="number"
                                min="0" step="0.01"
                                className="pl-10 text-right h-10"
                                value={advanceRecovery}
                                onChange={e => setAdvanceRecovery(e.target.value)}
                                disabled={isLocked}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 items-center">
                        <Label className="text-slate-600 text-sm font-normal">Retention Held</Label>
                        <div className="relative">
                            <span className="absolute left-3 top-2.5 text-slate-400 text-sm">LKR</span>
                            <Input
                                type="number"
                                min="0" step="0.01"
                                className="pl-10 text-right h-10"
                                value={retentionHeld}
                                onChange={e => setRetentionHeld(e.target.value)}
                                disabled={isLocked}
                            />
                        </div>
                    </div>
                    {(() => {
                        const maxRetention = totalContractValue * 0.05
                        const remainingAllowable = Math.max(0, maxRetention - previousRetentionTotal)

                        if (retAmt > remainingAllowable) {
                            return (
                                <div className="flex items-start text-xs text-warning bg-warning/10 p-3 rounded-md border border-warning/20 col-span-2">
                                    <AlertCircle className="w-4 h-4 mr-2 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-semibold mb-1">Retention Ceiling Exceeded</p>
                                        <p>You can only hold LKR {formatLKR(remainingAllowable)} for this IPC.</p>
                                        <p className="text-warning/80 mt-1 flex flex-col gap-0.5">
                                            <span>• Maximum limit (5%): LKR {formatLKR(maxRetention)}</span>
                                            <span>• Already held in prior IPCs: LKR {formatLKR(previousRetentionTotal)}</span>
                                        </p>
                                    </div>
                                </div>
                            )
                        }
                        return null
                    })()}

                    <div className="grid grid-cols-2 gap-4 items-center">
                        <Label className="text-slate-600 text-sm font-normal">Other Deductions</Label>
                        <div className="relative">
                            <span className="absolute left-3 top-2.5 text-slate-400 text-sm">LKR</span>
                            <Input
                                type="number"
                                min="0" step="0.01"
                                className="pl-10 text-right h-10"
                                value={otherDeductions}
                                onChange={e => setOtherDeductions(e.target.value)}
                                disabled={isLocked}
                            />
                        </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 text-sm font-semibold text-destructive border-t border-slate-200">
                        <span>Total Deductions:</span>
                        <span>- LKR {formatLKR(totalDeductions)}</span>
                    </div>
                </div>

                <div className="space-y-3 pt-2">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-600">VAT ({vatRatePct}% of Gross):</span>
                        <span className="font-medium text-slate-900">+ LKR {formatLKR(pVat)}</span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                        <span className="text-warning font-medium pb-1 border-b border-warning/20 border-dotted mb-1" title="1/3 of VAT is withheld directly by the government">Govt. Withholding (1/3 of VAT):</span>
                        <span className="font-medium text-warning">- LKR {formatLKR(pWithheld)}</span>
                    </div>

                    <div className="p-4 bg-primary/5 border border-primary/10 rounded-lg flex justify-between items-center mt-2">
                        <span className="font-bold text-primary">Net Payment Due:</span>
                        <span className="font-bold text-primary text-lg">LKR {formatLKR(pNet)}</span>
                    </div>

                    {isLocked && (
                        <div className="flex flex-col gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded border border-slate-100 mt-2">
                            <div className="flex items-center">
                                <AlertCircle className="w-3 h-3 mr-1.5 shrink-0" />
                                These values are locked as the IPC is {header.status}.
                            </div>
                            <div className="grid grid-cols-2 gap-x-4 pl-4.5">
                                <span>Saved Net Payment:</span><span className="font-medium text-slate-700">LKR {formatLKR(header.net_payment_due || 0)}</span>
                                <span>Saved Withheld VAT:</span><span className="font-medium text-slate-700">LKR {formatLKR(header.vat_withheld_amount || 0)}</span>
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
            {!isLocked && (
                <CardFooter className="bg-slate-50 border-t border-slate-100 p-4">
                    <Button
                        onClick={handleSave}
                        disabled={isSaving || !isDirty}
                        className="w-full bg-primary hover:bg-primary-hover text-primary-foreground"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                        {isSaving ? "Saving..." : "Save Financial Deductions"}
                    </Button>
                </CardFooter>
            )}
        </Card>
    )
}
