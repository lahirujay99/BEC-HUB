'use client'

import { useState } from "react"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Download, Eye, FileText, Image as ImageIcon, MoreHorizontal, ExternalLink } from "lucide-react"
import { format } from "date-fns"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Category Badge Color Map
const categoryStyles: Record<string, { bg: string; text: string; border: string }> = {
    letter_in: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
    letter_out: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
    bill_submitted: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
    bill_certified: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
    supply_bill: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
    handover_map: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
    boq_original: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200" },
    boq_ewo: { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
    testing_report: { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-200" },
    other: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200" },
}

const getStyle = (category: string) => categoryStyles[category] || categoryStyles.other

// Check if file is an image
const isImage = (url: string) => {
    if (!url) return false
    const ext = url.split('.').pop()?.toLowerCase()
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')
}

// Format category name for display
const formatCategory = (cat: string) => cat.replace(/_/g, ' ')

interface DocType {
    id: string
    name: string
    description?: string
    category: string
    reference_no?: string
    doc_date: string
    file_url: string
}

export function EvidenceCompactTable({ docs }: { docs: DocType[] }) {
    const [previewDoc, setPreviewDoc] = useState<DocType | null>(null)

    if (docs.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500 border rounded-xl border-dashed bg-slate-50/50">
                <FileText className="h-10 w-10 mb-3 text-slate-300" />
                <p className="font-medium">No documents found</p>
                <p className="text-sm text-slate-400 mt-1">Upload files to see them here</p>
            </div>
        )
    }

    return (
        <>
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                            <TableHead className="w-[52px] pl-4">Preview</TableHead>
                            <TableHead className="min-w-[200px]">Document</TableHead>
                            <TableHead className="w-[130px]">Category</TableHead>
                            <TableHead className="w-[100px]">Reference</TableHead>
                            <TableHead className="w-[110px]">Date</TableHead>
                            <TableHead className="w-[100px] text-right pr-4">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {docs.map((doc) => {
                            const style = getStyle(doc.category)
                            const isImg = isImage(doc.file_url)

                            return (
                                <TableRow
                                    key={doc.id}
                                    className="group hover:bg-slate-50/50 transition-colors cursor-pointer"
                                    onClick={() => setPreviewDoc(doc)}
                                >
                                    {/* Thumbnail */}
                                    <TableCell className="pl-4 py-2">
                                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200 group-hover:border-slate-300 transition-colors">
                                            {isImg ? (
                                                <img
                                                    src={doc.file_url}
                                                    alt=""
                                                    className="w-full h-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <FileText className="h-4 w-4 text-slate-400" />
                                            )}
                                        </div>
                                    </TableCell>

                                    {/* Document Details */}
                                    <TableCell className="py-2">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-medium text-slate-900 text-sm leading-tight line-clamp-1">
                                                {doc.name}
                                            </span>
                                            {doc.description && (
                                                <span className="text-xs text-slate-500 line-clamp-1">
                                                    {doc.description}
                                                </span>
                                            )}
                                        </div>
                                    </TableCell>

                                    {/* Category Badge */}
                                    <TableCell className="py-2">
                                        <Badge
                                            variant="outline"
                                            className={`${style.bg} ${style.text} ${style.border} text-[11px] font-medium px-2 py-0.5 capitalize`}
                                        >
                                            {formatCategory(doc.category)}
                                        </Badge>
                                    </TableCell>

                                    {/* Reference Number */}
                                    <TableCell className="py-2">
                                        <span className="font-mono text-xs text-slate-600">
                                            {doc.reference_no || "—"}
                                        </span>
                                    </TableCell>

                                    {/* Date */}
                                    <TableCell className="py-2">
                                        <span className="text-sm text-slate-600">
                                            {format(new Date(doc.doc_date), 'MMM dd, yyyy')}
                                        </span>
                                    </TableCell>

                                    {/* Actions */}
                                    <TableCell className="py-2 text-right pr-4" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-8 w-8 text-slate-500 hover:text-slate-900"
                                                onClick={() => setPreviewDoc(doc)}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="h-8 w-8 text-slate-500 hover:text-slate-900"
                                                >
                                                    <Download className="h-4 w-4" />
                                                </Button>
                                            </a>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="h-8 w-8 text-slate-500 hover:text-slate-900"
                                                    >
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-40">
                                                    <DropdownMenuItem onClick={() => setPreviewDoc(doc)}>
                                                        <Eye className="h-4 w-4 mr-2" />
                                                        Preview
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                                            <ExternalLink className="h-4 w-4 mr-2" />
                                                            Open in Tab
                                                        </a>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <a href={doc.file_url} download>
                                                            <Download className="h-4 w-4 mr-2" />
                                                            Download
                                                        </a>
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
            </div>

            {/* Preview Modal */}
            <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
                <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
                    <DialogHeader className="pb-4 border-b">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                                <DialogTitle className="text-lg font-semibold text-slate-900 truncate">
                                    {previewDoc?.name}
                                </DialogTitle>
                                {previewDoc?.description && (
                                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                                        {previewDoc.description}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Document Info Pills */}
                        <div className="flex flex-wrap gap-2 mt-3">
                            {previewDoc && (
                                <>
                                    <Badge
                                        variant="outline"
                                        className={`${getStyle(previewDoc.category).bg} ${getStyle(previewDoc.category).text} ${getStyle(previewDoc.category).border} capitalize`}
                                    >
                                        {formatCategory(previewDoc.category)}
                                    </Badge>
                                    {previewDoc.reference_no && (
                                        <Badge variant="outline" className="font-mono text-slate-600">
                                            Ref: {previewDoc.reference_no}
                                        </Badge>
                                    )}
                                    <Badge variant="outline" className="text-slate-600">
                                        {format(new Date(previewDoc.doc_date), 'MMMM dd, yyyy')}
                                    </Badge>
                                </>
                            )}
                        </div>
                    </DialogHeader>

                    {/* Preview Content */}
                    <div className="flex-1 overflow-auto py-4 min-h-[300px]">
                        {previewDoc && isImage(previewDoc.file_url) ? (
                            <div className="flex items-center justify-center h-full bg-slate-50 rounded-lg p-4">
                                <img
                                    src={previewDoc.file_url}
                                    alt={previewDoc.name}
                                    className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-lg"
                                />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-slate-500 bg-slate-50 rounded-lg py-12">
                                <FileText className="h-16 w-16 mb-4 text-slate-300" />
                                <p className="font-medium">Preview not available</p>
                                <p className="text-sm text-slate-400 mt-1">Download the file to view its contents</p>
                            </div>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button variant="outline" onClick={() => setPreviewDoc(null)}>
                            Close
                        </Button>
                        {previewDoc && (
                            <a href={previewDoc.file_url} target="_blank" rel="noopener noreferrer">
                                <Button className="gap-2">
                                    <Download className="h-4 w-4" />
                                    Download File
                                </Button>
                            </a>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
