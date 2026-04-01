'use client'

import { useState } from 'react'
import { addLabourEntry } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { HardHat } from "lucide-react"
import { LABOUR_CATEGORIES } from '@/types/daily-logs'

export function LabourDialog({
    projectId,
    logId,
}: {
    projectId: string
    logId: string
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [useCustom, setUseCustom] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        const result = await addLabourEntry(logId, projectId, formData)

        if (result.success) {
            toast.success(result.message)
            setOpen(false)
            setUseCustom(false)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-primary border-primary/20 hover:bg-primary/5">
                    <HardHat className="mr-2 h-4 w-4" />
                    Add Labour
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Record Workforce</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Category</Label>
                            <button
                                type="button"
                                onClick={() => setUseCustom(!useCustom)}
                                className="text-xs text-indigo-600 hover:underline"
                            >
                                {useCustom ? 'Use preset' : 'Custom category'}
                            </button>
                        </div>
                        {useCustom ? (
                            <Input name="category" placeholder="Enter custom category..." required />
                        ) : (
                            <Select name="category" required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select category..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {LABOUR_CATEGORIES.map(cat => (
                                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label>Headcount</Label>
                        <Input name="count" type="number" min="1" step="1" placeholder="Number of workers" required />
                    </div>

                    <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                        {loading ? "Adding..." : "Add Labour Entry"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
