'use client'

import { useState } from 'react'
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    SortingState,
    useReactTable,
} from "@tanstack/react-table"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { DocLibraryDocument, DocLibraryCategory } from "@/types/doc-library"
import { incrementDownloadCount, deleteTemplate } from "@/app/dashboard/documents/actions"
import { saveAs } from 'file-saver'
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import {
    ArrowUpDown, Download, FileText, FileImage,
    FileSpreadsheet, MoreHorizontal, Trash2, Edit
} from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"

interface DocumentTableProps {
    data: DocLibraryDocument[]
    categories: DocLibraryCategory[]
    isEditor: boolean
}

const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export function DocumentTable({ data, categories, isEditor }: DocumentTableProps) {
    const [sorting, setSorting] = useState<SortingState>([])

    // Shared state for actions (simplified for the table view MVP)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [activeDoc, setActiveDoc] = useState<DocLibraryDocument | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDownload = async (doc: DocLibraryDocument) => {
        try {
            saveAs(doc.file_url, doc.file_name)
            await incrementDownloadCount(doc.id)
        } catch (error) {
            console.error(error)
            toast.error('Download failed')
        }
    }

    const handleDelete = async () => {
        if (!activeDoc) return
        setIsDeleting(true)
        const formData = new FormData()
        formData.append('id', activeDoc.id)

        const result = await deleteTemplate(formData)
        if (result.success) {
            toast.success(result.message)
            setDeleteOpen(false)
        } else {
            toast.error(result.message)
        }
        setIsDeleting(false)
        setActiveDoc(null)
    }

    const columns: ColumnDef<DocLibraryDocument>[] = [
        {
            accessorKey: "name",
            header: ({ column }) => {
                return (
                    <Button variant="ghost" className="-ml-3 h-8" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
                        Template Name
                        <ArrowUpDown className="ml-2 h-4 w-4 text-slate-400" />
                    </Button>
                )
            },
            cell: ({ row }) => {
                const doc = row.original
                const ext = doc.file_extension.toLowerCase()
                let Icon = FileText
                let colorClass = "text-slate-500 bg-slate-100"

                if (ext === 'pdf') { colorClass = "text-red-600 bg-red-50"; Icon = FileText }
                else if (['doc', 'docx'].includes(ext)) { colorClass = "text-blue-600 bg-blue-50"; Icon = FileText }
                else if (['xls', 'xlsx'].includes(ext)) { colorClass = "text-emerald-600 bg-emerald-50"; Icon = FileSpreadsheet }
                else if (['png', 'jpg', 'jpeg'].includes(ext)) { colorClass = "text-amber-600 bg-amber-50"; Icon = FileImage }

                return (
                    <div className="flex items-center gap-3">
                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${colorClass}`}>
                            <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex flex-col">
                            <span className="font-medium text-slate-900 truncate max-w-[200px] sm:max-w-xs">{doc.name}</span>
                            {doc.description && <span className="text-xs text-slate-500 truncate max-w-[200px] sm:max-w-xs">{doc.description}</span>}
                        </div>
                    </div>
                )
            },
        },
        {
            accessorKey: "category.name",
            header: "Category",
            cell: ({ row }) => {
                const cat = row.original.category
                if (!cat) return <span className="text-slate-400 text-xs">-</span>
                return (
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-${cat.color}-50 text-${cat.color}-700 border border-${cat.color}-100`}>
                        {cat.name}
                    </span>
                )
            }
        },
        {
            accessorKey: "file_size",
            header: "Size",
            cell: ({ row }) => <span className="text-slate-500">{formatBytes(row.getValue("file_size"))}</span>,
        },
        {
            accessorKey: "download_count",
            header: ({ column }) => {
                return (
                    <Button variant="ghost" className="-ml-3 h-8" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
                        Downloads
                        <ArrowUpDown className="ml-2 h-4 w-4 text-slate-400" />
                    </Button>
                )
            },
            cell: ({ row }) => <span className="text-slate-600 font-medium pl-2">{row.getValue("download_count")}</span>,
        },
        {
            accessorKey: "uploaded_at",
            header: "Added",
            cell: ({ row }) => {
                const date = new Date(row.getValue("uploaded_at"))
                return <span className="text-slate-500 whitespace-nowrap">{formatDistanceToNow(date, { addSuffix: true })}</span>
            }
        },
        {
            id: "actions",
            cell: ({ row }) => {
                const doc = row.original
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleDownload(doc)}>
                                <Download className="mr-2 h-4 w-4" /> Download
                            </DropdownMenuItem>
                            {isEditor && (
                                <>
                                    <DropdownMenuSeparator />
                                    {/* For full editing, grid view is recommended. Using simple delete here for MVP. */}
                                    <DropdownMenuItem
                                        onClick={() => { setActiveDoc(doc); setDeleteOpen(true); }}
                                        className="text-red-600 focus:text-red-600 focus:bg-red-50"
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
    ]

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
        state: {
            sorting,
        },
        initialState: {
            pagination: {
                pageSize: 10,
            },
        },
    })

    return (
        <>
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="hidden md:block overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            {table.getHeaderGroups().map((headerGroup) => (
                                <TableRow key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => {
                                        return (
                                            <TableHead key={header.id} className="whitespace-nowrap">
                                                {header.isPlaceholder
                                                    ? null
                                                    : flexRender(
                                                        header.column.columnDef.header,
                                                        header.getContext()
                                                    )}
                                            </TableHead>
                                        )
                                    })}
                                </TableRow>
                            ))}
                        </TableHeader>
                        <TableBody>
                            {table.getRowModel().rows?.length ? (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow
                                        key={row.id}
                                        data-state={row.getIsSelected() && "selected"}
                                        className="hover:bg-slate-50 transition-colors"
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={columns.length} className="h-24 text-center text-slate-500">
                                        No results.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Mobile list view */}
                <div className="md:hidden flex flex-col divide-y divide-slate-100">
                    {table.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => {
                            const doc = row.original;
                            const ext = doc.file_extension.toLowerCase();
                            let Icon = FileText;
                            let colorClass = "text-slate-500 bg-slate-100";

                            if (ext === 'pdf') { colorClass = "text-red-600 bg-red-50"; Icon = FileText }
                            else if (['doc', 'docx'].includes(ext)) { colorClass = "text-blue-600 bg-blue-50"; Icon = FileText }
                            else if (['xls', 'xlsx'].includes(ext)) { colorClass = "text-emerald-600 bg-emerald-50"; Icon = FileSpreadsheet }
                            else if (['png', 'jpg', 'jpeg'].includes(ext)) { colorClass = "text-amber-600 bg-amber-50"; Icon = FileImage }

                            const cat = doc.category;

                            return (
                                <div key={doc.id} className="p-4 flex gap-3 bg-white hover:bg-slate-50 transition-colors group">
                                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${colorClass}`}>
                                        <Icon className="h-5 w-5" />
                                    </div>
                                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <h4 className="font-semibold text-sm text-slate-900 truncate leading-tight">{doc.name}</h4>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-6 w-6 p-0 shrink-0 text-slate-400 group-hover:text-slate-600">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => handleDownload(doc)}>
                                                        <Download className="mr-2 h-4 w-4" /> Download
                                                    </DropdownMenuItem>
                                                    {isEditor && (
                                                        <>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => { setActiveDoc(doc); setDeleteOpen(true); }}
                                                                className="text-red-600 focus:text-red-600 focus:bg-red-50"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                            </DropdownMenuItem>
                                                        </>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                                            {cat && (
                                                <span className={`inline-flex items-center rounded-sm px-1.5 py-0 text-[10px] font-medium bg-${cat.color}-50 text-${cat.color}-700`}>
                                                    {cat.name}
                                                </span>
                                            )}
                                            <span className="flex items-center"><Download className="h-3 w-3 mr-1 opacity-70" /> {doc.download_count}</span>
                                            <span>{formatBytes(doc.file_size)}</span>
                                            <span className="truncate">{formatDistanceToNow(new Date(doc.uploaded_at), { addSuffix: true })}</span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    ) : (
                        <div className="p-8 text-center text-slate-500">
                            No documents found.
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {table.getPageCount() > 1 && (
                    <div className="flex items-center justify-end space-x-2 py-3 px-4 border-t border-slate-100 bg-slate-50/30">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                        >
                            Previous
                        </Button>
                        <span className="text-sm text-slate-500 mx-2">
                            Page {table.getState().pagination.pageIndex + 1} of{" "}
                            {table.getPageCount()}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                        >
                            Next
                        </Button>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-red-600">Delete Template</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to remove <strong>"{activeDoc?.name}"</strong>?
                            This action will hide it from the company library.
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
        </>
    )
}
