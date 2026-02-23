'use client'

import { useState } from 'react'
import { certifyDocument } from '@/app/dashboard/projects/[id]/evidence/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { FileBadge, FileUp } from "lucide-react"

export function UploadCertifiedDialog({
    projectId,
    docId,
    docName
}: {
    projectId: string;
    docId: string;
    docName: string;
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        const result = await certifyDocument(formData, projectId, docId)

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
                <Button variant="outline" size="sm" className="h-8 border-green-200 text-green-700 hover:bg-green-50">
                    <FileBadge className="mr-2 h-4 w-4" />
                    Certify Copy
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Upload Certified Document</DialogTitle>
                    <DialogDescription>
                        Attach the signed, stamped, or finalized version of <strong className="text-slate-900">{docName}</strong>.
                        This will mark the document as Certified.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="rounded-lg border-2 border-dashed border-slate-200 p-6 text-center hover:bg-slate-50 transition">
                        <Label htmlFor="cert_file" className="cursor-pointer block">
                            <FileUp className="h-8 w-8 mx-auto text-slate-400 mb-2" />
                            <span className="text-sm font-medium text-slate-600">Select Certified File (PDF/Image)</span>
                        </Label>
                        <Input id="cert_file" name="file" type="file" required className="hidden" accept=".pdf,.jpg,.jpeg,.png,.docx" />
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700">
                            {loading ? "Uploading & Certifying..." : "Confirm & Certify"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
