"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { createVariationAction } from "@/lib/actions/variations"

interface VariationFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: string;
    boqNodes: any[];
}

export function VariationFormModal({ isOpen, onClose, projectId, boqNodes }: VariationFormModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)

    const [type, setType] = useState("EWO")
    const [refNo, setRefNo] = useState("")
    const [description, setDescription] = useState("")
    const [boqNodeId, setBoqNodeId] = useState("")
    const [qtyDelta, setQtyDelta] = useState("")
    const [rateOverride, setRateOverride] = useState("")

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!boqNodeId) {
            toast.error("Please select a target BOQ item.")
            return
        }

        setIsSubmitting(true)

        const payload = {
            variation_type: type as any,
            reference_no: refNo,
            description: description,
            boq_node_id: boqNodeId,
            project_id: projectId,
            qty_delta: parseFloat(qtyDelta) || 0,
            rate_override_lkr: type === 'SSR' ? (parseFloat(rateOverride) || null) : null
        }

        // Auto-correct qty sign for omission
        if (type === 'OMISSION' && payload.qty_delta > 0) {
            payload.qty_delta = -payload.qty_delta
        }

        try {
            const result = await createVariationAction(projectId, payload)
            if (result.success) {
                toast.success("Variation created as Draft.")

                // Reset form
                setRefNo("")
                setDescription("")
                setQtyDelta("")
                setRateOverride("")
                setBoqNodeId("")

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

    // Find selected node to show base rate context
    const selectedNode = boqNodes.find(n => n.id === boqNodeId)

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>New Variation Order</DialogTitle>
                    <DialogDescription>
                        Record a change to the BOQ baseline. Variations start as Drafts and must be approved.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Variation Type</Label>
                            <Select value={type} onValueChange={setType}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="EWO">EWO (Extra Scope/Qty)</SelectItem>
                                    <SelectItem value="OMISSION">OMISSION (Reduced Scope/Qty)</SelectItem>
                                    <SelectItem value="SSR">SSR (New Rate)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Reference No. (e.g. V.O. 01)</Label>
                            <Input
                                required
                                placeholder="V.O. Number"
                                value={refNo}
                                onChange={e => setRefNo(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Target BOQ Item</Label>
                        <Select value={boqNodeId} onValueChange={setBoqNodeId}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select BOQ item to vary" />
                            </SelectTrigger>
                            <SelectContent>
                                {boqNodes.map((node) => (
                                    <SelectItem key={node.id} value={node.id} className="text-sm">
                                        {node.cesmm3_code ? `${node.cesmm3_code} - ` : ''}{node.description}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {selectedNode && (
                            <p className="text-xs text-slate-500">
                                Base Qty: {selectedNode.baseline_qty} {selectedNode.uom} | Base Rate: LKR {selectedNode.baseline_rate_lkr}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label>Description of Change</Label>
                        <Input
                            required
                            placeholder="Reason for variation..."
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Quantity {type === 'OMISSION' ? 'Reduction' : 'Addition'}</Label>
                            <Input
                                type="number"
                                step="any"
                                required
                                placeholder="0.00"
                                value={qtyDelta}
                                onChange={e => setQtyDelta(e.target.value)}
                            />
                        </div>
                        {type === 'SSR' && (
                            <div className="space-y-2">
                                <Label>New Rate Override (LKR)</Label>
                                <Input
                                    type="number"
                                    step="any"
                                    required
                                    placeholder="0.00"
                                    value={rateOverride}
                                    onChange={e => setRateOverride(e.target.value)}
                                />
                            </div>
                        )}
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700">
                            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                            {isSubmitting ? "Creating..." : "Save Draft"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
