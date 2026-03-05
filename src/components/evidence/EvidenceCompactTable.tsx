'use client'

import { useState } from "react"
import { useParams } from "next/navigation"
import { UploadCertifiedDialog } from "./UploadCertifiedDialog"
import { deleteDocument } from "@/app/dashboard/projects/[id]/evidence/actions"
import { toast } from "sonner"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import {
    Download,
    Eye,
    FileText,
    MoreHorizontal,
    FileSpreadsheet,
    FileType,
    Presentation,
    File,
    CheckCircle2,
    Clock,
    ExternalLink,
    Trash2
} from "lucide-react"
import { format } from "date-fns"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// Category Badge Color Map
const categoryStyles: Record<string, { bg: string; text: string; border: string }> = {
    // Mandatory
    ssr: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
    boq_ewo: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
    ipc_bill: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
    drawing: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
    handover_map: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
    // Standard
    correspondence: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200" },
    site_instruction: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
    submittal: { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
    quality_report: { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-200" },
    progress_report: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
    // Legacy mapping (to keep colors nice for old docs)
    letter_in: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200" },
    letter_out: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
    bill_submitted: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
    bill_certified: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
    supply_bill: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
    boq_original: { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200" },
    testing_report: { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-200" },
    // Default
    other: { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-200" },
}

const getStyle = (category: string) => categoryStyles[category] || categoryStyles.other

// Get file extension from URL
const getFileExtension = (url: string): string => {
    if (!url) return ""
    return url.split('.').pop()?.toLowerCase() || ""
}

// Check if file is an image
const isImage = (url: string) => {
    const ext = getFileExtension(url)
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)
}

// File type configuration with icons, colors, and labels
const FILE_TYPE_CONFIG: Record<string, {
    icon: React.ElementType
    bgColor: string
    iconColor: string
    label: string
}> = {
    // PDF
    pdf: {
        icon: FileText,
        bgColor: "bg-red-50",
        iconColor: "text-red-600",
        label: "PDF"
    },
    // Word Documents
    doc: {
        icon: FileType,
        bgColor: "bg-blue-50",
        iconColor: "text-blue-600",
        label: "DOC"
    },
    docx: {
        icon: FileType,
        bgColor: "bg-blue-50",
        iconColor: "text-blue-600",
        label: "DOCX"
    },
    // Excel Spreadsheets
    xls: {
        icon: FileSpreadsheet,
        bgColor: "bg-emerald-50",
        iconColor: "text-emerald-600",
        label: "XLS"
    },
    xlsx: {
        icon: FileSpreadsheet,
        bgColor: "bg-emerald-50",
        iconColor: "text-emerald-600",
        label: "XLSX"
    },
    csv: {
        icon: FileSpreadsheet,
        bgColor: "bg-emerald-50",
        iconColor: "text-emerald-600",
        label: "CSV"
    },
    // PowerPoint
    ppt: {
        icon: Presentation,
        bgColor: "bg-orange-50",
        iconColor: "text-orange-600",
        label: "PPT"
    },
    pptx: {
        icon: Presentation,
        bgColor: "bg-orange-50",
        iconColor: "text-orange-600",
        label: "PPTX"
    },
    // Text files
    txt: {
        icon: FileText,
        bgColor: "bg-slate-100",
        iconColor: "text-slate-500",
        label: "TXT"
    },
    // Default
    default: {
        icon: File,
        bgColor: "bg-slate-100",
        iconColor: "text-slate-400",
        label: "FILE"
    }
}

// Get file type config based on extension
const getFileTypeConfig = (url: string) => {
    const ext = getFileExtension(url)
    return FILE_TYPE_CONFIG[ext] || FILE_TYPE_CONFIG.default
}

// Format category name for display
const formatCategory = (cat: string) => {
    switch (cat) {
        case 'ssr': return 'SSR'
        case 'boq_ewo': return 'EWO'
        case 'ipc_bill': return 'IPC'
        default: return cat.replace(/_/g, ' ')
    }
}

// File Type Icon Component
function FileTypeIcon({ url }: { url: string }) {
    const config = getFileTypeConfig(url)
    const IconComponent = config.icon

    return (
        <div className={`w-10 h-10 rounded-lg ${config.bgColor} flex flex-col items-center justify-center border border-slate-200 group-hover:border-slate-300 transition-colors relative`}>
            <IconComponent className={`h-4 w-4 ${config.iconColor}`} />
            <span className={`text-[8px] font-bold ${config.iconColor} mt-0.5 uppercase tracking-tight`}>
                {config.label}
            </span>
        </div>
    )
}

interface DocType {
    id: string
    name: string
    description?: string
    category: string
    reference_no?: string
    doc_date: string
    file_url: string
    status?: string
    certified_file_url?: string
}

export function EvidenceCompactTable({ docs, isReadOnly = false }: { docs: DocType[], isReadOnly?: boolean }) {
    const [previewDoc, setPreviewDoc] = useState<DocType | null>(null)
    const [docToDelete, setDocToDelete] = useState<DocType | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const params = useParams()
    const projectId = params.id as string

    const handleDelete = async () => {
        if (!docToDelete) return
        setIsDeleting(true)
        const result = await deleteDocument(projectId, docToDelete.id)
        if (result.success) {
            toast.success(result.message)
            setDocToDelete(null)
        } else {
            toast.error(result.message)
        }
        setIsDeleting(false)
    }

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
                            <TableHead className="w-[100px]">Status</TableHead>
                            <TableHead className="w-[100px]">Reference</TableHead>
                            <TableHead className="w-[110px]">Date</TableHead>
                            <TableHead className="w-[140px] text-right pr-4">Actions</TableHead>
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
                                    {/* Thumbnail / File Type Icon */}
                                    <TableCell className="pl-4 py-2">
                                        {isImg ? (
                                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200 group-hover:border-slate-300 transition-colors">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={doc.file_url}
                                                    alt=""
                                                    className="w-full h-full object-cover"
                                                    loading="lazy"
                                                />
                                            </div>
                                        ) : (
                                            <FileTypeIcon url={doc.file_url} />
                                        )}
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

                                    {/* Status Badge */}
                                    <TableCell className="py-2">
                                        {doc.status === 'certified' ? (
                                            <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-none flex items-center gap-1 w-fit">
                                                <CheckCircle2 className="h-3 w-3" /> Certified
                                            </Badge>
                                        ) : doc.status === 'rejected' ? (
                                            <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-none w-fit">
                                                Rejected
                                            </Badge>
                                        ) : (
                                            <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-none flex items-center gap-1 w-fit">
                                                <Clock className="h-3 w-3" /> Submitted
                                            </Badge>
                                        )}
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
                                        <div className="flex items-center justify-end gap-2">

                                            {!isReadOnly && (
                                                <UploadCertifiedDialog
                                                    projectId={projectId}
                                                    docId={doc.id}
                                                    docName={doc.name}
                                                    isCertified={doc.status === 'certified'}
                                                />
                                            )}

                                            <div className="flex items-center gap-1">
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="h-8 w-8 text-slate-500 hover:text-slate-900"
                                                    onClick={() => setPreviewDoc(doc)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>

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
                                                    <DropdownMenuContent align="end" className="w-48">
                                                        <DropdownMenuItem onClick={() => setPreviewDoc(doc)}>
                                                            <Eye className="h-4 w-4 mr-2" />
                                                            Preview Request
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem asChild>
                                                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                                                <ExternalLink className="h-4 w-4 mr-2" />
                                                                Open Original
                                                            </a>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem asChild>
                                                            <a href={doc.file_url} download>
                                                                <Download className="h-4 w-4 mr-2" />
                                                                Download Original
                                                            </a>
                                                        </DropdownMenuItem>

                                                        {doc.status === 'certified' && doc.certified_file_url && (
                                                            <>
                                                                <div className="h-px bg-slate-200 my-1"></div>
                                                                <DropdownMenuItem asChild className="text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50 font-medium">
                                                                    <a href={doc.certified_file_url} download>
                                                                        <CheckCircle2 className="h-4 w-4 mr-2" />
                                                                        Download Certified
                                                                    </a>
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}

                                                        {!isReadOnly && (
                                                            <>
                                                                <div className="h-px bg-slate-200 my-1"></div>
                                                                <DropdownMenuItem
                                                                    className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                                                    onClick={() => setDocToDelete(doc)}
                                                                >
                                                                    <Trash2 className="h-4 w-4 mr-2" />
                                                                    Delete Document
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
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
                <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col" aria-describedby={undefined}>
                    <DialogHeader className="pb-4 border-b">
                        <VisuallyHidden>
                            <DialogDescription>Document Preview</DialogDescription>
                        </VisuallyHidden>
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
                                {/* eslint-disable-next-line @next/next/no-img-element */}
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
                            <div className="flex gap-2">
                                <a href={previewDoc.file_url} target="_blank" rel="noopener noreferrer">
                                    <Button variant={previewDoc.status === 'certified' ? 'outline' : 'default'} className="gap-2">
                                        <Download className="h-4 w-4" />
                                        Original Form
                                    </Button>
                                </a>
                                {previewDoc.status === 'certified' && previewDoc.certified_file_url && (
                                    <a href={previewDoc.certified_file_url} target="_blank" rel="noopener noreferrer">
                                        <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                                            <CheckCircle2 className="h-4 w-4" />
                                            Certified Copy
                                        </Button>
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={!!docToDelete} onOpenChange={(open) => !open && setDocToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete the document <strong className="text-slate-900">{docToDelete?.name}</strong>.
                            {docToDelete?.status === 'certified' ? ' Both the original AND the certified copy will be permanently removed.' : ' This action cannot be undone.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault() // Prevent closing dialog immediately so we can show loading state
                                handleDelete()
                            }}
                            disabled={isDeleting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {isDeleting ? "Deleting..." : "Delete Document"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
