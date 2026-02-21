'use client'

import { useState } from 'react'
import { uploadEvidence } from '@/app/dashboard/projects/[id]/evidence/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { UploadCloud, FileUp } from "lucide-react"

export function UploadEvidenceDialog({ projectId, isReadOnly = false }: { projectId: string; isReadOnly?: boolean }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  if (isReadOnly) return null

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await uploadEvidence(formData, projectId)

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
          <UploadCloud className="mr-2 h-4 w-4" />
          Upload Document
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Upload New Evidence</DialogTitle>
          <DialogDescription>
            Add documents with full tracking details for audit purposes.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">

          {/* FILE PICKER */}
          <div className="rounded-lg border-2 border-dashed border-slate-200 p-6 text-center hover:bg-slate-50 transition">
            <Label htmlFor="file" className="cursor-pointer block">
              <FileUp className="h-8 w-8 mx-auto text-slate-400 mb-2" />
              <span className="text-sm font-medium text-slate-600">Click to Select File (PDF / Image)</span>
            </Label>
            <Input id="file" name="file" type="file" required className="hidden" accept=".pdf,.jpg,.jpeg,.png,.docx" />
          </div>

          {/* NAME & CATEGORY */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Document Name*</Label>
              <Input name="display_name" placeholder="e.g. Sept Supply Invoice" required />
            </div>
            <div className="space-y-2">
              <Label>Category*</Label>
              <Select name="category" required>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Correspondence</SelectLabel>
                    <SelectItem value="letter_in">Letter (Received from Client)</SelectItem>
                    <SelectItem value="letter_out">Letter (Sent to Client)</SelectItem>
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Financials</SelectLabel>
                    <SelectItem value="bill_submitted">Bill Request (Submitted)</SelectItem>
                    <SelectItem value="bill_certified">Payment Certificate (Certified)</SelectItem>
                    <SelectItem value="supply_bill">Material Supply Invoice</SelectItem>
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Scope & Quality</SelectLabel>
                    <SelectItem value="boq_original">Master BOQ</SelectItem>
                    <SelectItem value="boq_ewo">Extra Work Order (EWO)</SelectItem>
                    <SelectItem value="testing_report">Quality/Test Report</SelectItem>
                  </SelectGroup>
                  <SelectItem value="handover_map">As-Built Map</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* DATES & REF */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Document Date*</Label>
              <Input name="doc_date" type="date" required />
              <p className="text-[10px] text-slate-500">Date ON the document</p>
            </div>
            <div className="space-y-2">
              <Label>Reference No (Optional)</Label>
              <Input name="ref_no" placeholder="Inv-001 or Let-Ref" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notes / Description</Label>
            <Textarea name="description" placeholder="Any specific details for search..." />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={loading} className="w-full bg-indigo-600">
              {loading ? "Uploading & Indexing..." : "Save to Digital Library"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}