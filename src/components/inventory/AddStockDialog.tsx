'use client'

import { useState } from 'react'
import { createItem } from '@/app/dashboard/projects/[id]/inventory/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { PlusIcon } from "lucide-react"

export function AddStockDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await createItem(formData, projectId)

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
        <Button className="bg-indigo-600 hover:bg-indigo-700">
          <PlusIcon className="mr-2 h-4 w-4" />
          New Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New Inventory Item</DialogTitle>
          <DialogDescription>
            Define a new material type to track for this project.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-2">
              <Label>Material Name</Label>
              <Input name="item_name" placeholder="e.g. 110mm PVC Pipe (Type 1000)" required />
            </div>
            <div className="space-y-2">
              <Label>Item Code</Label>
              <Input name="item_code" placeholder="e.g. 010..." />
            </div>
          </div>
          <p className="text-[10px] text-slate-500 -mt-2">
            To add stock to an existing item, use the "Receive" button in the table.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Initial Quantity</Label>
              <Input name="quantity" type="number" step="0.01" placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label>Unit of Measure</Label>
              <Select name="unit" defaultValue="meters">
                <SelectTrigger>
                  <SelectValue placeholder="Unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="meters">Meters (Pipes)</SelectItem>
                  <SelectItem value="nos">Numbers (Fittings)</SelectItem>
                  <SelectItem value="kg">Kg (Cement/Iron)</SelectItem>
                  <SelectItem value="cubes">Cubes (Sand)</SelectItem>
                  <SelectItem value="liters">Liters</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Alert Threshold (Low Stock)</Label>
            <Input name="reorder_level" type="number" defaultValue={10} />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Creating..." : "Create Item"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}