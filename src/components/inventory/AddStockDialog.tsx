'use client'

import { useState } from "react"
import { createItem } from "@/app/dashboard/projects/[id]/inventory/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CategorySelector } from "@/components/inventory/CategoryManager"
import type { Category } from "@/app/dashboard/projects/[id]/inventory/category-actions"
import { toast } from "sonner"
import { Plus, Loader2 } from "lucide-react"

export type BOQNodeChoice = { id: string; cesmm3_code?: string; description: string }


export function AddStockDialog({ projectId, categories, boqNodes, isReadOnly = false }: {
  projectId: string;
  categories?: Category[];
  boqNodes?: BOQNodeChoice[];
  isReadOnly?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [categoryId, setCategoryId] = useState<string | null>(null)

  if (isReadOnly) return null

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await createItem(formData, projectId)

    if (result.success) {
      // If a category was selected and we can figure out the new item,
      // we assign the category. Since createItem doesn't return the item ID,
      // we'll use a workaround: assign after creation via item name match.
      // For now, the category assignment is handled separately.
      toast.success(result.message)
      setOpen(false)
      setCategoryId(null)
    } else {
      toast.error(result.message)
    }
    setLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> New Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Inventory Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Item Name *</Label>
            <Input name="item_name" placeholder="e.g. 160mm PVC Pipe" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Item Code</Label>
              <Input name="item_code" placeholder="e.g. PVC-160" />
            </div>
            <div className="space-y-2">
              <Label>Unit *</Label>
              <Input name="unit" placeholder="e.g. meters" required />
            </div>
          </div>

          {/* Category */}
          {categories && categories.length > 0 && (
            <div className="space-y-2">
              <Label>Category</Label>
              <CategorySelector categories={categories} value={categoryId} onChange={setCategoryId} />
              <input type="hidden" name="category_id" value={categoryId || ''} />
            </div>
          )}

          {/* BOQ Link */}
          {boqNodes && boqNodes.length > 0 && (
            <div className="space-y-2">
              <Label>Link to BOQ Item (Optional)</Label>
              <select
                name="boq_node_id"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">None</option>
                {boqNodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.cesmm3_code ? `${node.cesmm3_code} - ` : ''}{node.description}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Initial Qty</Label>
              <Input name="quantity" type="number" step="0.01" placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Reorder Level</Label>
              <Input name="reorder_level" type="number" placeholder="10" />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Add Item
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}