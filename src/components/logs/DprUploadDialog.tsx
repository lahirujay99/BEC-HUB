'use client'

import { useState } from 'react'
import { uploadDprDocument } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { FileText, FileUp } from "lucide-react"

export function DprUploadDialog({ projectId, logId }: { projectId: string, logId: string }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        const result = await uploadDprDocument(logId, projectId, formData)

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
                    <FileText className="mr-2 h-4 w-4" />
                    Add DPR Scan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>Upload Physical DPR</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid w-full items-center gap-1.5">
                        <Label htmlFor="dpr_file">Scan or Photo (PDF, JPG, PNG)</Label>
                        <div className="flex items-center gap-2 border-2 border-dashed rounded-md p-4 bg-slate-50">
                            <FileUp className="h-6 w-6 text-slate-400" />
                            <Input
                                id="dpr_file"
                                name="file"
                                type="file"
                                accept="image/jpeg,image/png,application/pdf"
                                required
                                className="bg-transparent border-0"
                            />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Attach the scanned or photographed Daily Progress Report.
                        </p>
                    </div>

                    <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                        {loading ? "Uploading..." : "Upload Document"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
