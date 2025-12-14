'use client'

import { useState } from 'react'
import { createBill } from '@/app/dashboard/projects/[id]/billing/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Plus, Receipt } from "lucide-react"

export function NewBillDialog({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await createBill(formData, projectId)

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
          <Plus className="mr-2 h-4 w-4" />
          Create Payment Request
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Generate Interim Bill</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-2">
               <Label>Bill Reference No</Label>
               <Input name="bill_ref_no" placeholder="Interim-01" required />
             </div>
             <div className="space-y-2">
               <Label>Status</Label>
               <Select name="status" defaultValue="draft">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft (Planning)</SelectItem>
                    <SelectItem value="submitted">Submitted (Sent)</SelectItem>
                  </SelectContent>
               </Select>
             </div>
          </div>

          <div className="space-y-2">
            <Label>Requested Amount (LKR)</Label>
            <div className="relative">
               <span className="absolute left-3 top-2.5 text-slate-500 text-sm">Rs.</span>
               <Input name="total_amount" type="number" step="0.01" className="pl-10 font-mono" placeholder="0.00" required />
            </div>
            <p className="text-[10px] text-slate-500">Value of work done this period.</p>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea name="description" placeholder="Payment for excavation work Km 0+200..." />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Creating..." : "Generate Bill Record"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}