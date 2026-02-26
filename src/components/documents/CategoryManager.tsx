'use client'

import { useState } from 'react'
import { DocLibraryCategory } from "@/types/doc-library"
import { createCategory, deleteCategory } from "@/app/dashboard/documents/actions"
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Settings2, Trash2, FolderPlus } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function CategoryManager({ categories }: { categories: DocLibraryCategory[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const COLORS = [
        { value: 'slate', label: 'Slate' },
        { value: 'indigo', label: 'Indigo' },
        { value: 'red', label: 'Red' },
        { value: 'blue', label: 'Blue' },
        { value: 'emerald', label: 'Emerald' },
        { value: 'amber', label: 'Amber' },
        { value: 'purple', label: 'Purple' },
        { value: 'orange', label: 'Orange' },
        { value: 'cyan', label: 'Cyan' },
    ]

    async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const form = event.currentTarget
        const formData = new FormData(form)

        const result = await createCategory(formData)

        if (result.success) {
            toast.success(result.message)
            form.reset()
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    async function handleDelete(id: string) {
        setDeletingId(id)
        const result = await deleteCategory(id)

        if (result.success) {
            toast.success(result.message)
        } else {
            toast.error(result.message)
        }
        setDeletingId(null)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="bg-white text-slate-600 hover:text-slate-900 w-10 p-0" title="Manage Categories">
                    <Settings2 className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-h-[85vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Manage Categories</DialogTitle>
                    <DialogDescription>
                        Add or remove template categories to organize the company library.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-6 py-4 overflow-y-auto pr-2">

                    {/* CREATE NEW FORM */}
                    <form onSubmit={handleCreate} className="space-y-4 p-4 bg-slate-50 border border-slate-100 rounded-lg">
                        <h4 className="text-sm font-medium flex items-center gap-2">
                            <FolderPlus className="h-4 w-4 text-indigo-500" />
                            Add New Category
                        </h4>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2 col-span-2 md:col-span-1">
                                <Label>Name</Label>
                                <Input name="name" placeholder="e.g. Design Specs" required />
                            </div>

                            <div className="space-y-2 col-span-2 md:col-span-1">
                                <Label>Color Tag</Label>
                                <Select name="color" defaultValue="slate">
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select color" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {COLORS.map(c => (
                                            <SelectItem key={c.value} value={c.value}>
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-3 h-3 rounded-full bg-${c.value}-500`} />
                                                    {c.label}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Description (Optional)</Label>
                            <Input name="description" placeholder="Brief explanation of what goes here" />
                        </div>

                        <Button type="submit" disabled={loading} className="w-full bg-slate-900 border-none hover:bg-slate-800">
                            {loading ? "Creating..." : "Create Category"}
                        </Button>
                    </form>

                    {/* LIST EXISTING CATEGORIES */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-medium text-slate-700">Existing Categories</h4>

                        {categories.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-4 bg-slate-50 rounded border border-slate-100 border-dashed">
                                No custom categories defined yet.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {categories.map(cat => (
                                    <li key={cat.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border border-slate-100 rounded-lg gap-2 bg-white">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium flex items-center gap-2">
                                                <div className={`w-2 h-2 rounded-full bg-${cat.color}-500`} />
                                                {cat.name}
                                            </span>
                                            {cat.description && (
                                                <span className="text-[10px] text-slate-500 mt-1 line-clamp-1">{cat.description}</span>
                                            )}
                                        </div>

                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 self-end sm:self-auto"
                                            disabled={deletingId === cat.id}
                                            onClick={() => handleDelete(cat.id)}
                                        >
                                            <Trash2 className="h-4 w-4 sm:mr-2" />
                                            <span className="hidden sm:inline">{deletingId === cat.id ? "..." : "Delete"}</span>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <p className="text-[10px] text-slate-400 mt-2 flex items-center">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 mr-1.5" />
                            You cannot delete categories that currently contain documents. Move or delete those documents first.
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
