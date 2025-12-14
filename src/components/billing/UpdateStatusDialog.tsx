'use client'

import { useState } from 'react'
import { updateBillStatus } from '@/app/dashboard/projects/[id]/billing/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Pencil } from "lucide-react"

export function UpdateStatusDialog({ bill, projectId }: { bill: any, projectId: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await updateBillStatus(formData, bill.id, projectId)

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
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-indigo-600">
           <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Update Bill Status</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
           
           <div className="p-3 bg-slate-50 rounded border text-sm text-slate-600 mb-2">
             <span className="block font-bold">Request: {bill.bill_ref_no}</span>
             Submitted Value: {Number(bill.total_amount).toLocaleString()} LKR
           </div>

           <div className="space-y-2">
             <Label>Current Status</Label>
             <Select name="status" defaultValue={bill.status}>
               <SelectTrigger><SelectValue /></SelectTrigger>
               <SelectContent>
                 <SelectItem value="submitted">Submitted</SelectItem>
                 <SelectItem value="approved">Approved/Certified</SelectItem>
                 <SelectItem value="paid">Payment Received</SelectItem>
                 <SelectItem value="rejected">Rejected</SelectItem>
               </SelectContent>
             </Select>
           </div>

           {/* Show this field if confirming payment */}
           <div className="space-y-2">
              <Label>Certified / Approved Amount</Label>
              <Input name="certified_amount" type="number" step="0.01" defaultValue={bill.certified_amount || bill.total_amount} />
              <p className="text-[10px] text-slate-500">The amount NWSDB agreed to pay.</p>
           </div>
           
           <div className="space-y-2">
              <Label>Payment Date (If Paid)</Label>
              <Input name="payment_date" type="date" defaultValue={bill.payment_date} />
           </div>

           <Button type="submit" disabled={loading} className="w-full">
              Update Status
           </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}