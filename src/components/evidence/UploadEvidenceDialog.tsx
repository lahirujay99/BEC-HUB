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
import { UploadCloud, FileUp, X, FileText } from "lucide-react"

export function UploadEvidenceDialog({ projectId, isReadOnly = false }: { projectId: string; isReadOnly?: boolean }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  if (isReadOnly) return null

  // Format file size helper
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0])
    }
  }

  // Clear selected file
  const handleClearFile = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedFile(null)
    // Also clear the actual input value
    const fileInput = document.getElementById('file') as HTMLInputElement
    if (fileInput) fileInput.value = ''
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    // If selectedFile is somehow missing from form but we have it in state, append it manually
    if (selectedFile && !formData.get('file')) {
        formData.append('file', selectedFile)
    }

    const result = await uploadEvidence(formData, projectId)

    if (result.success) {
      toast.success(result.message)
      setOpen(false)
      setSelectedFile(null) // Reset state on success
    } else {
      toast.error(result.message)
    }
    setLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
        setOpen(newOpen)
        if (!newOpen) setSelectedFile(null) // Reset when optionally closing
    }}>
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
          <div className={`rounded-lg border-2 border-dashed transition p-6 text-center ${selectedFile ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 hover:bg-slate-50'}`}>
            <Label htmlFor="file" className="cursor-pointer block relative">
              {selectedFile ? (
                 <div className="flex flex-col items-center">
                    <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center mb-3 text-indigo-600">
                        <FileText className="h-6 w-6" />
                    </div>
                    <span className="text-sm font-semibold text-slate-800 line-clamp-1 break-all px-4">{selectedFile.name}</span>
                    <span className="text-xs text-slate-500 mt-1">{formatFileSize(selectedFile.size)}</span>
                    
                    <button 
                        onClick={handleClearFile}
                        className="absolute right-0 top-0 p-1.5 rounded-md hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition"
                        title="Remove file"
                        type="button"
                    >
                        <X className="h-4 w-4" />
                    </button>
                 </div>
              ) : (
                 <>
                    <FileUp className="h-8 w-8 mx-auto text-slate-400 mb-2" />
                    <span className="text-sm font-medium text-slate-600">Click to Select File (PDF / Image)</span>
                 </>
              )}
            </Label>
            <Input 
                id="file" 
                name="file" 
                type="file" 
                required={!selectedFile}
                className="hidden" 
                accept=".pdf,.jpg,.jpeg,.png,.docx,.doc,.xls,.xlsx" 
                onChange={handleFileChange}
            />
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
                    <SelectLabel>Mandatory</SelectLabel>
                    <SelectItem value="ssr">SSR (Schedule of Rates)</SelectItem>
                    <SelectItem value="boq_ewo">EWO (Extra Work Order)</SelectItem>
                    <SelectItem value="ipc_bill">IPC (Payment Certificate)</SelectItem>
                    <SelectItem value="drawing">Drawings</SelectItem>
                    <SelectItem value="handover_map">Maps</SelectItem>
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Standard</SelectLabel>
                    <SelectItem value="correspondence">Correspondence (Letters)</SelectItem>
                    <SelectItem value="site_instruction">Site Instructions</SelectItem>
                    <SelectItem value="submittal">Submittals</SelectItem>
                    <SelectItem value="quality_report">Quality / Test Reports</SelectItem>
                    <SelectItem value="progress_report">Progress Reports & Photos</SelectItem>
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Other</SelectLabel>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectGroup>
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