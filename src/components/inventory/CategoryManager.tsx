'use client'

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { FolderTree, Plus, Trash2, ChevronRight, ChevronDown, Loader2, Sparkles, FolderOpen, Folder } from "lucide-react"
import { createCategory, deleteCategory, seedDefaultCategories } from "@/app/dashboard/projects/[id]/inventory/category-actions"
import type { Category } from "@/app/dashboard/projects/[id]/inventory/category-actions"
import { cn } from "@/lib/utils"

// ═══════════════════════════════════════════
// CategorySelector — Dropdown for picking a category
// ═══════════════════════════════════════════
interface SelectorProps {
    categories: Category[]
    value: string | null
    onChange: (categoryId: string | null) => void
    placeholder?: string
}

export function CategorySelector({ categories, value, onChange, placeholder }: SelectorProps) {
    // Build flat list with indentation for hierarchy
    const buildFlatOptions = (cats: Category[], depth: number = 0): { id: string; name: string; depth: number }[] => {
        const result: { id: string; name: string; depth: number }[] = []
        const roots = cats.filter(c => c.parent_id === null)
        const addChildren = (parentId: string | null, d: number) => {
            cats.filter(c => c.parent_id === parentId).forEach(c => {
                result.push({ id: c.id, name: c.name, depth: d })
                addChildren(c.id, d + 1)
            })
        }
        addChildren(null, 0)
        return result
    }

    const options = buildFlatOptions(categories)

    return (
        <Select value={value || 'none'} onValueChange={(val) => onChange(val === 'none' ? null : val)}>
            <SelectTrigger className="w-full">
                <SelectValue placeholder={placeholder || "Select category..."} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="none">
                    <span className="text-slate-400">No Category</span>
                </SelectItem>
                {options.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                        <span style={{ paddingLeft: `${opt.depth * 16}px` }} className="flex items-center gap-1">
                            {opt.depth === 0 ? <Folder className="h-3 w-3 text-amber-500" /> : <FolderOpen className="h-3 w-3 text-slate-400" />}
                            {opt.name}
                        </span>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    )
}

// ═══════════════════════════════════════════
// CategoryManager — Full CRUD dialog for managing categories
// ═══════════════════════════════════════════
interface ManagerProps {
    projectId: string
    categories: Category[]
}

export function CategoryManager({ projectId, categories }: ManagerProps) {
    const [open, setOpen] = useState(false)
    const [newName, setNewName] = useState('')
    const [parentId, setParentId] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [seeding, setSeeding] = useState(false)

    const handleCreate = async () => {
        if (!newName.trim()) return
        setLoading(true)
        const res = await createCategory(projectId, newName, parentId)
        setLoading(false)
        if (res.success) {
            toast.success(`Category "${newName}" created`)
            setNewName('')
            setParentId(null)
        } else {
            toast.error(res.message)
        }
    }

    const handleDelete = async (catId: string, catName: string) => {
        if (!confirm(`Delete "${catName}" and all sub-categories?`)) return
        const res = await deleteCategory(catId, projectId)
        if (res.success) toast.success("Category deleted")
        else toast.error(res.message)
    }

    const handleSeed = async () => {
        setSeeding(true)
        const res = await seedDefaultCategories(projectId)
        setSeeding(false)
        if (res.success) toast.success(res.message)
        else toast.error(res.message)
    }

    // Build tree for display
    const roots = categories.filter(c => c.parent_id === null)

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <FolderTree className="mr-2 h-4 w-4" /> Categories
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FolderTree className="h-5 w-5 text-amber-600" /> Manage Categories
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {/* Seed Default */}
                    {categories.length === 0 && (
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-center">
                            <p className="text-sm text-amber-700 mb-3">No categories yet. Load NWSDB defaults?</p>
                            <Button onClick={handleSeed} disabled={seeding} className="bg-amber-600 hover:bg-amber-700">
                                {seeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                                Load Default Categories
                            </Button>
                        </div>
                    )}

                    {/* Category Tree */}
                    {roots.length > 0 && (
                        <div className="border rounded-lg divide-y">
                            {roots.map(root => (
                                <CategoryNode key={root.id} category={root} allCategories={categories} onDelete={handleDelete} depth={0} />
                            ))}
                        </div>
                    )}

                    {/* Add New */}
                    <div className="p-3 bg-slate-50 rounded-lg space-y-3">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Add New Category</p>
                        <div className="flex gap-2">
                            <Input
                                placeholder="Category name..."
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                className="flex-1"
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                            />
                            <Button onClick={handleCreate} disabled={loading || !newName.trim()} size="sm">
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                            </Button>
                        </div>
                        <div>
                            <label className="text-xs text-slate-400">Parent (optional):</label>
                            <CategorySelector categories={categories} value={parentId} onChange={setParentId} placeholder="Top-level (root)" />
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

// ─── Tree Node ───
function CategoryNode({
    category,
    allCategories,
    onDelete,
    depth
}: {
    category: Category
    allCategories: Category[]
    onDelete: (id: string, name: string) => void
    depth: number
}) {
    const [expanded, setExpanded] = useState(true)
    const children = allCategories.filter(c => c.parent_id === category.id)
    const hasChildren = children.length > 0

    return (
        <div>
            <div
                className={cn(
                    "flex items-center justify-between px-3 py-2 hover:bg-slate-50 group",
                    depth > 0 && "border-l-2 border-slate-200"
                )}
                style={{ paddingLeft: `${12 + depth * 20}px` }}
            >
                <div className="flex items-center gap-2 min-w-0">
                    {hasChildren ? (
                        <button onClick={() => setExpanded(!expanded)} className="p-0.5 hover:bg-slate-200 rounded">
                            {expanded ? <ChevronDown className="h-3 w-3 text-slate-400" /> : <ChevronRight className="h-3 w-3 text-slate-400" />}
                        </button>
                    ) : (
                        <span className="w-4" />
                    )}
                    {depth === 0 ? <Folder className="h-4 w-4 text-amber-500 shrink-0" /> : <FolderOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                    <span className={cn("text-sm truncate", depth === 0 ? "font-semibold text-slate-900" : "text-slate-600")}>
                        {category.name}
                    </span>
                    {hasChildren && (
                        <span className="text-xs text-slate-400">({children.length})</span>
                    )}
                </div>
                <Button
                    variant="ghost" size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500"
                    onClick={() => onDelete(category.id, category.name)}
                >
                    <Trash2 className="h-3 w-3" />
                </Button>
            </div>
            {expanded && hasChildren && (
                <div>
                    {children.map(child => (
                        <CategoryNode key={child.id} category={child} allCategories={allCategories} onDelete={onDelete} depth={depth + 1} />
                    ))}
                </div>
            )}
        </div>
    )
}
