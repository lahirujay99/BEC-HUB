"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { createIpcAction } from "@/lib/actions/ipc-billing"

interface IpcFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: string;
    nextIpcNumber: number;
    contractStartDate?: string | null;
    contractEndDate?: string | null;
}

export function IpcFormModal({ isOpen, onClose, projectId, nextIpcNumber, contractStartDate, contractEndDate }: IpcFormModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)

    const [ipcNumber, setIpcNumber] = useState(nextIpcNumber.toString())
    const [periodStart, setPeriodStart] = useState("")
    const [periodEnd, setPeriodEnd] = useState("")
    const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!periodStart || !periodEnd) {
            toast.error("Please provide both start and end dates.")
            return
        }

        if (new Date(periodEnd) < new Date(periodStart)) {
            toast.error("Period End date must be after Period Start date.")
            return
        }

        setIsSubmitting(true)

        const payload = {
            project_id: projectId,
            ipc_number: parseInt(ipcNumber),
            period_start: periodStart,
            period_end: periodEnd,
            idempotency_key: idempotencyKey
        }

        try {
            const result = await createIpcAction(projectId, payload)
            if (result.success) {
                toast.success("Draft IPC Created! Line items populated from Baseline BOQ.")

                // Reset form
                setIpcNumber((parseInt(ipcNumber) + 1).toString())
                setPeriodStart("")
                setPeriodEnd("")
                setIdempotencyKey(crypto.randomUUID())

                onClose()
            } else {
                toast.error(result.error || "Validation failed.")
            }
        } catch (err) {
            toast.error("An unexpected error occurred.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>Create New Payment Certificate</DialogTitle>
                    <DialogDescription>
                        This action creates a draft IPC. It automatically copies all active BOQ line items over for claiming quantities.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">

                    <div className="space-y-2">
                        <Label>IPC Number</Label>
                        <Input
                            type="number"
                            required
                            min={1}
                            value={ipcNumber}
                            onChange={e => setIpcNumber(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Period Start</Label>
                            <Input
                                type="date"
                                required
                                value={periodStart}
                                onChange={e => setPeriodStart(e.target.value)}
                                min={contractStartDate || undefined}
                                max={contractEndDate || undefined}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Period End</Label>
                            <Input
                                type="date"
                                required
                                value={periodEnd}
                                onChange={e => setPeriodEnd(e.target.value)}
                                min={contractStartDate || undefined}
                                max={contractEndDate || undefined}
                            />
                        </div>
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700">
                            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                            {isSubmitting ? "Generating..." : "Generate IPC Lines"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
