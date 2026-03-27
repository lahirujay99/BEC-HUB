'use client'

import { useState } from 'react'
import { uploadTemplate } from '@/app/dashboard/documents/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { FileUp, FileType, Hash } from "lucide-react"
import { DocLibraryCategory, MAX_FILE_SIZE } from "@/types/doc-library"

export function UploadTemplateDialog({ categories }: { categories: DocLibraryCategory[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [tags, setTags] = useState<string>('')
    const [selectedFile, setSelectedFile] = useState<File | null>(null)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const form = event.currentTarget
        const formData = new FormData(form)

        // File size check
        const file = formData.get('file') as File
        if (file && file.size > MAX_FILE_SIZE) {
            toast.error(`File too large. Maximum size is 25MB.`)
            setLoading(false)
            return
        }

        // Format tags properly
        const tagsArray = tags.split(',')
            .map(t => t.trim())
            .filter(t => t.length > 0)
        formData.set('tags', JSON.stringify(tagsArray))

        const result = await uploadTemplate(formData)

        if (result.success) {
            toast.success(result.message)
            setOpen(false)
            form.reset()
            setTags('')
            setSelectedFile(null)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-[#E85D2C] text-white hover:bg-[#D14E22] shadow">
                    <FileUp className="mr-2 h-4 w-4" />
                    Upload Template
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[85vh]">
                <DialogHeader>
                    <DialogTitle>Upload Company Template</DialogTitle>
                    <DialogDescription>
                        Add a document to the central library. Supported formats: PDF, Word, Excel, Images.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    {/* FILE PICKER */}
                    <div className="rounded-xl border-2 border-dashed border-slate-200 p-6 text-center hover:bg-slate-50 transition cursor-pointer relative group">
                        <Label htmlFor="file" className="cursor-pointer flex flex-col items-center justify-center w-full h-full">
                            {selectedFile ? (
                                <>
                                    <div className="h-12 w-12 rounded-full bg-emerald-50 flex items-center justify-center mb-3">
                                        <FileType className="h-6 w-6 text-emerald-500" />
                                    </div>
                                    <span className="text-sm font-semibold text-slate-800 break-words max-w-full px-2">
                                        {selectedFile.name}
                                    </span>
                                    <span className="text-xs text-emerald-600 font-medium mt-1">
                                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB — Ready to upload
                                    </span>
                                </>
                            ) : (
                                <>
                                    <div className="h-12 w-12 rounded-full bg-[#E85D2C]/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                                        <FileType className="h-6 w-6 text-[#E85D2C]" />
                                    </div>
                                    <span className="text-sm font-medium text-slate-700">Click to Select File</span>
                                    <span className="text-xs text-slate-500 mt-1">PDF, DOCX, XLSX up to 25MB</span>
                                </>
                            )}
                        </Label>
                        <Input
                            id="file"
                            name="file"
                            type="file"
                            required
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                            onChange={(e) => {
                                const file = e.target.files?.[0] || null
                                setSelectedFile(file)
                            }}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Display Name*</Label>
                        <Input name="name" placeholder="e.g. Standard Subcontractor Agreement" required />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Category</Label>
                            <Select name="category_id">
                                <SelectTrigger>
                                    <SelectValue placeholder="Select category..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Tags (Comma separated)</Label>
                            <div className="relative">
                                <Hash className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                                <Input
                                    value={tags}
                                    onChange={(e) => setTags(e.target.value)}
                                    className="pl-9"
                                    placeholder="contract, legal, 2026"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Description / Usage Notes</Label>
                        <Textarea
                            name="description"
                            placeholder="When should this template be used? Any instructions?"
                            className="resize-none h-20"
                        />
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => { setOpen(false); setSelectedFile(null); setTags(''); }} className="mr-3">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="w-32 bg-[#E85D2C] text-white hover:bg-[#D14E22] shadow cursor-pointer">
                            {loading ? "Uploading..." : "Save Template"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
