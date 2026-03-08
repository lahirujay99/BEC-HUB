'use client'

import { useState } from 'react'
import { DocLibraryDocument, DocLibraryCategory } from "@/types/doc-library"
import { incrementDownloadCount, deleteTemplate, updateTemplate } from "@/app/dashboard/documents/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import {
    FileText, FileImage, Download, MoreVertical, Trash2, Edit,
    Clock, HardDrive, Hash, FileSpreadsheet, Eye
} from "lucide-react"
import { saveAs } from 'file-saver'
import { formatDistanceToNow } from 'date-fns'

interface DocumentCardProps {
    document: DocLibraryDocument
    isEditor: boolean
    categories: DocLibraryCategory[]
}

const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export function DocumentCard({ document: doc, isEditor, categories }: DocumentCardProps) {
    const [isDownloading, setIsDownloading] = useState(false)

    // Dialog states
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [isUpdating, setIsUpdating] = useState(false)

    // Edit form state
    const [editTags, setEditTags] = useState(doc.tags.join(', '))

    // 1. Download Handler
    const handleDownload = async () => {
        setIsDownloading(true)
        try {
            // Trigger the file download
            saveAs(doc.file_url, doc.file_name)
            // Attempt to increment in background
            await incrementDownloadCount(doc.id)
        } catch (error) {
            console.error(error)
            toast.error('Download failed')
        } finally {
            setIsDownloading(false)
        }
    }

    // 2. Delete Handler
    const handleDelete = async () => {
        setIsDeleting(true)
        const formData = new FormData()
        formData.append('id', doc.id)

        const result = await deleteTemplate(formData)

        if (result.success) {
            toast.success(result.message)
            setDeleteOpen(false)
        } else {
            toast.error(result.message)
        }
        setIsDeleting(false)
    }

    // 3. Edit Handler
    const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setIsUpdating(true)

        const form = e.currentTarget
        const formData = new FormData(form)
        formData.append('id', doc.id)

        // Format tags
        const tagsArray = editTags.split(',').map(t => t.trim()).filter(Boolean)
        formData.set('tags', JSON.stringify(tagsArray))

        const result = await updateTemplate(formData)

        if (result.success) {
            toast.success(result.message)
            setEditOpen(false)
        } else {
            toast.error(result.message)
        }
        setIsUpdating(false)
    }

    // Determine Icon based on file type
    const getFileIcon = () => {
        const ext = doc.file_extension?.toLowerCase()

        if (ext === 'pdf') {
            return <div className="h-10 w-10 shrink-0 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shadow-sm border border-red-100"><FileText className="h-5 w-5" /></div>
        }
        if (ext === 'doc' || ext === 'docx') {
            return <div className="h-10 w-10 shrink-0 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm border border-blue-100"><FileText className="h-5 w-5" /></div>
        }
        if (ext === 'xls' || ext === 'xlsx') {
            return <div className="h-10 w-10 shrink-0 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm border border-emerald-100"><FileSpreadsheet className="h-5 w-5" /></div>
        }
        if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') {
            return <div className="h-10 w-10 shrink-0 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shadow-sm border border-amber-100"><FileImage className="h-5 w-5" /></div>
        }

        // Default
        return <div className="h-10 w-10 shrink-0 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shadow-sm border border-slate-200"><FileText className="h-5 w-5" /></div>
    }

    return (
        <>
            {/* ---------------- CARD COMPONENT ---------------- */}
            <div className="group relative bg-white rounded-2xl p-5 border border-slate-200 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-100/50 transition-all duration-300 flex flex-col h-full animate-fade-in-up">

                {/* Top row: Icon & Menu */}
                <div className="flex items-start justify-between gap-3 mb-3">
                    {getFileIcon()}

                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate" title={doc.name}>{doc.name}</h3>
                        {doc.category ? (
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium mt-1 bg-${doc.category.color}-50 text-${doc.category.color}-700 border border-${doc.category.color}-100`}>
                                {doc.category.name}
                            </span>
                        ) : (
                            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium mt-1 bg-slate-100 text-slate-600 border border-slate-200">
                                Uncategorized
                            </span>
                        )}
                    </div>

                    {/* Context Menu */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-900 shrink-0 -mr-2">
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={handleDownload} disabled={isDownloading}>
                                <Download className="mr-2 h-4 w-4" />
                                Download
                            </DropdownMenuItem>
                            {doc.file_type.includes('pdf') || doc.file_type.includes('image') ? (
                                <DropdownMenuItem onClick={() => window.open(doc.file_url, '_blank')}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View in Browser
                                </DropdownMenuItem>
                            ) : null}

                            {isEditor && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => setEditOpen(true)}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        Edit Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-red-600 focus:text-red-600 focus:bg-red-50">
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete Template
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Description & Tags */}
                <div className="mb-4 flex-1">
                    {doc.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 mb-2 leading-relaxed" title={doc.description}>
                            {doc.description}
                        </p>
                    )}
                    {doc.tags && doc.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                            {doc.tags.map(tag => (
                                <span key={tag} className="text-[10px] text-slate-400 bg-slate-50 border border-slate-100 rounded px-1.5 py-0.5 whitespace-nowrap">
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Bottom Area: Meta info and Download Button */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-auto">
                    <div className="flex flex-col gap-1 text-[10px] text-slate-400">
                        <span className="flex items-center gap-1">
                            <HardDrive className="h-3 w-3" /> {formatBytes(doc.file_size)} • {doc.file_extension.toUpperCase()}
                        </span>
                        <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> Added {formatDistanceToNow(new Date(doc.uploaded_at), { addSuffix: true })}
                        </span>
                    </div>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownload}
                        disabled={isDownloading}
                        className="h-8 px-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                        title={`Downloaded ${doc.download_count || 0} times`}
                    >
                        <Download className="h-4 w-4 mr-1.5" />
                        <span className="text-xs font-semibold">{doc.download_count > 0 ? doc.download_count : ''} Get</span>
                    </Button>
                </div>
            </div>

            {/* ---------------- EDIT DIALOG ---------------- */}
            {isEditor && (
                <Dialog open={editOpen} onOpenChange={setEditOpen}>
                    <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                            <DialogTitle>Edit Template Details</DialogTitle>
                            <DialogDescription>
                                Update the metadata for "{doc.name}". This will not replace the actual file.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleEdit} className="space-y-4 py-2">
                            <div className="space-y-2">
                                <Label>Display Name*</Label>
                                <Input name="name" defaultValue={doc.name} required />
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select name="category_id" defaultValue={doc.category_id || undefined}>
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
                                    <Hash className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
                                    <Input
                                        value={editTags}
                                        onChange={(e) => setEditTags(e.target.value)}
                                        className="pl-8"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Description</Label>
                                <Textarea name="description" defaultValue={doc.description || ''} className="h-20 resize-none" />
                            </div>
                            <DialogFooter className="pt-2 border-t border-slate-100">
                                <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                                <Button type="submit" disabled={isUpdating} className="bg-indigo-600">
                                    {isUpdating ? "Saving..." : "Save Changes"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            )}

            {/* ---------------- DELETE DIALOG ---------------- */}
            {isEditor && (
                <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle className="text-red-600">Delete Template</DialogTitle>
                            <DialogDescription>
                                Are you sure you want to remove <strong>"{doc.name}"</strong>?
                                This action will hide it from the company library, but the file will remain in cloud storage.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="gap-2 sm:gap-0 mt-4">
                            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
                            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                                {isDeleting ? "Deleting..." : "Yes, Delete It"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    )
}
