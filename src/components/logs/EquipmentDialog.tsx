'use client'

import { useState } from 'react'
import { addEquipmentEntry } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Truck } from "lucide-react"

export function EquipmentDialog({
    projectId,
    logId,
}: {
    projectId: string
    logId: string
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        const result = await addEquipmentEntry(logId, projectId, formData)

        if (result.success) {
            toast.success(result.message)
            setOpen(false)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-primary border-primary/20 hover:bg-primary/5">
                    <Truck className="mr-2 h-4 w-4" />
                    Add Equipment
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Record Equipment Usage</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Equipment Name</Label>
                        <Input name="equipment_name" placeholder="e.g. Excavator, Compactor..." required />
                    </div>

                    <div className="space-y-2">
                        <Label>Hours Worked</Label>
                        <Input name="hours_worked" type="number" min="0" step="0.5" placeholder="0.0" />
                    </div>

                    <div className="space-y-2">
                        <Label>Remarks (Optional)</Label>
                        <Textarea name="remarks" placeholder="e.g. Idle due to rain after 2pm" rows={2} />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                        {loading ? "Adding..." : "Add Equipment Entry"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
