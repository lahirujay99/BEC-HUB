'use client'

import { useState } from 'react'
import { addStock } from '@/app/dashboard/projects/[id]/inventory/actions'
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
import { PackagePlus } from "lucide-react"

export function AddStockDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await addStock(formData, projectId)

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
          <PackagePlus className="mr-2 h-4 w-4" />
          Receive Materials
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Stock In / Receivables</DialogTitle>
          <DialogDescription>
            Record new materials received from the Waterboard or Supplier.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Material Name (Item Type)</Label>
            <Input name="item_name" placeholder="e.g. 110mm PVC Pipe (Type 1000)" required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Quantity Received</Label>
              <Input name="quantity" type="number" step="0.01" required placeholder="0.00" />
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
                 </SelectContent>
               </Select>
            </div>
          </div>

          <div className="space-y-2">
             <Label>Alert Threshold (Low Stock)</Label>
             <Input name="reorder_level" type="number" defaultValue={10} />
             <p className="text-[10px] text-slate-500">Badge turns red if stock drops below this.</p>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Updating Stock..." : "Confirm Receipt"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}