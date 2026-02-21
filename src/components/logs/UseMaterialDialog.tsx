'use client'

import { useState } from 'react'
import { recordMaterialUsage } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Boxes } from "lucide-react"

// We pass the list of available inventory items to this component
type InventoryItem = {
  id: string
  item_name: string
  quantity_in_stock: number
  unit: string
}

export function UseMaterialDialog({
  projectId,
  logId,
  inventory
}: {
  projectId: string
  logId: string
  inventory: InventoryItem[]
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await recordMaterialUsage(logId, projectId, formData)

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
        <Button variant="outline" size="sm" className="text-slate-600">
          <Boxes className="mr-2 h-4 w-4" />
          Add Materials Used
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Record Material Usage</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">

          <div className="space-y-2">
            <Label>Select Material</Label>
            <Select name="inventory_id" required>
              <SelectTrigger className="w-full [&>span]:truncate [&>span]:max-w-[450px]">
                <SelectValue placeholder="Choose item..." />
              </SelectTrigger>
              <SelectContent>
                {inventory.map((item) => (
                  <SelectItem key={item.id} value={item.id} disabled={item.quantity_in_stock <= 0}>
                    {item.item_name} (Stock: {item.quantity_in_stock} {item.unit})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Quantity Used</Label>
            <Input name="quantity_used" type="number" step="0.01" placeholder="0.00" required />
            <p className="text-[10px] text-slate-500">This amount will be deducted from current stock.</p>
          </div>

          <Button type="submit" disabled={loading} className="w-full bg-slate-800">
            {loading ? "Updating Inventory..." : "Deduct from Stock"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}