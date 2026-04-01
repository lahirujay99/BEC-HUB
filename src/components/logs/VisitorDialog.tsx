'use client'

import { useState } from 'react'
import { addVisitorEntry } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { UserCheck } from "lucide-react"

export function VisitorDialog({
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
        const result = await addVisitorEntry(logId, projectId, formData)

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
                    <UserCheck className="mr-2 h-4 w-4" />
                    Add Visitor
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Record Site Visitor</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Visitor Name</Label>
                        <Input name="visitor_name" placeholder="Full name" required />
                    </div>

                    <div className="space-y-2">
                        <Label>Designation / Organization</Label>
                        <Input name="designation" placeholder="e.g. NWSDB Engineer, Consultant" />
                    </div>

                    <div className="space-y-2">
                        <Label>Purpose of Visit</Label>
                        <Input name="purpose" placeholder="e.g. Site inspection, progress review" />
                    </div>

                    <div className="space-y-2">
                        <Label>Remarks (Optional)</Label>
                        <Textarea name="remarks" placeholder="Observations, instructions given..." rows={2} />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                        {loading ? "Adding..." : "Add Visitor Record"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
