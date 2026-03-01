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
import { FileBadge, FileUp, X, FileText } from "lucide-react"

export function UploadCertifiedDialog({
    projectId,
    docId,
    docName,
    isCertified = false
}: {
    projectId: string;
    docId: string;
    docName: string;
    isCertified?: boolean;
}) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)

    // Format file size helper
    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes'
        const k = 1024
        const sizes = ['Bytes', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
    }

    // Handle file selection
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0])
        }
    }

    // Clear selected file
    const handleClearFile = (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setSelectedFile(null)
        // Also clear the actual input value
        const fileInput = document.getElementById('cert_file') as HTMLInputElement
        if (fileInput) fileInput.value = ''
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        // If selectedFile is somehow missing from form but we have it in state, append it manually
        if (selectedFile && !formData.get('file')) {
            formData.append('file', selectedFile)
        }

        const result = await certifyDocument(formData, projectId, docId)

        if (result.success) {
            toast.success(result.message)
            setOpen(false)
            setSelectedFile(null) // Reset state on success
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    return (
        <Dialog open={open} onOpenChange={(newOpen) => {
            setOpen(newOpen)
            if (!newOpen) setSelectedFile(null) // Reset when optionally closing
        }}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className={`h-8 ${isCertified ? 'border-amber-200 text-amber-700 hover:bg-amber-50' : 'border-green-200 text-green-700 hover:bg-green-50'}`} onClick={(e) => e.stopPropagation()}>
                    <FileBadge className="mr-2 h-4 w-4" />
                    {isCertified ? 'Replace Certified' : 'Certify Copy'}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]" onClick={(e) => e.stopPropagation()}>
                <DialogHeader>
                    <DialogTitle>{isCertified ? 'Replace Certified Document' : 'Upload Certified Document'}</DialogTitle>
                    <DialogDescription>
                        Attach the signed, stamped, or finalized version of <strong className="text-slate-900">{docName}</strong>.
                        This will {isCertified ? 'replace the existing certified copy' : 'mark the document as Certified'}.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className={`rounded-lg border-2 border-dashed transition p-6 text-center ${selectedFile ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-200 hover:bg-slate-50'}`}>
                        <Label htmlFor="cert_file" className="cursor-pointer block relative">
                            {selectedFile ? (
                                <div className="flex flex-col items-center">
                                    <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3 text-emerald-600">
                                        <FileText className="h-6 w-6" />
                                    </div>
                                    <span className="text-sm font-semibold text-slate-800 line-clamp-1 break-all px-4">{selectedFile.name}</span>
                                    <span className="text-xs text-slate-500 mt-1">{formatFileSize(selectedFile.size)}</span>

                                    <button
                                        onClick={handleClearFile}
                                        className="absolute right-0 top-0 p-1.5 rounded-md hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition"
                                        title="Remove file"
                                        type="button"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <FileUp className="h-8 w-8 mx-auto text-slate-400 mb-2" />
                                    <span className="text-sm font-medium text-slate-600">Select Certified File (PDF/Image)</span>
                                </>
                            )}
                        </Label>
                        <Input
                            id="cert_file"
                            name="file"
                            type="file"
                            required={!selectedFile}
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png,.docx,.doc,.xls,.xlsx"
                            onChange={handleFileChange}
                        />
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button type="submit" disabled={loading} className={`w-full ${isCertified ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'}`}>
                            {loading ? (isCertified ? "Replacing..." : "Uploading & Certifying...") : (isCertified ? "Confirm & Replace" : "Confirm & Certify")}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
