'use client'

import { useState, useRef } from "react"
import { createProject } from "@/app/dashboard/actions"
import { extractContractData } from "@/app/dashboard/actions/extract-contract"
import type { ContractExtraction } from "@/lib/schemas/contract-extraction"
import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog as Dialog,
  ResponsiveDialogContent as DialogContent,
  ResponsiveDialogDescription as DialogDescription,
  ResponsiveDialogHeader as DialogHeader,
  ResponsiveDialogTitle as DialogTitle,
  ResponsiveDialogTrigger as DialogTrigger,
} from "@/components/ui/responsive-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import {
  PlusCircle,
  Calculator,
  Upload,
  Sparkles,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react"

export function NewProjectDialog() {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionStatus, setExtractionStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [fileName, setFileName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form state for auto-fill
  const [formData, setFormData] = useState({
    contract_no: '',
    name: '',
    location: '',
    parent_scheme_name: '',
    client_division: '',
    approving_authority: '',
    award_date: '',
    duration_days: '',
    end_date_target: '',
    contract_value: '',
    contingency_rate: '10',
    has_vat: true,
    variation_notes: ''
  })

  // Auto-calc end date when date or days change
  function calculateEnd(startDate: string, days: number) {
    if (!startDate || !days) return ''
    const date = new Date(startDate)
    date.setDate(date.getDate() + days)
    return date.toISOString().split('T')[0]
  }

  // Handle field changes
  function handleInputChange(field: keyof typeof formData, value: string | boolean) {
    setFormData(prev => {
      const updated = { ...prev, [field]: value }

      // Auto-calculate end date
      if (field === 'award_date' || field === 'duration_days') {
        const startDate = field === 'award_date' ? value as string : prev.award_date
        const days = field === 'duration_days' ? Number(value) : Number(prev.duration_days)
        updated.end_date_target = calculateEnd(startDate, days)
      }

      return updated
    })
  }

  // Handle file upload for AI extraction
  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setFileName(file.name)
    setIsExtracting(true)
    setExtractionStatus('idle')

    try {
      const formDataToSend = new FormData()
      formDataToSend.append('file', file)

      const result = await extractContractData(formDataToSend)

      if (result.success) {
        // Auto-fill form with extracted data
        const data = result.data as ContractExtraction
        setFormData(prev => ({
          contract_no: data.contract_no || prev.contract_no,
          name: data.name || prev.name,
          location: data.location || prev.location,
          parent_scheme_name: data.parent_scheme_name || prev.parent_scheme_name,
          client_division: data.client_division || prev.client_division,
          approving_authority: data.approving_authority || prev.approving_authority,
          award_date: data.award_date || prev.award_date,
          duration_days: data.duration_days?.toString() || prev.duration_days,
          end_date_target: data.end_date_target || prev.end_date_target,
          contract_value: data.contract_value?.toString() || prev.contract_value,
          contingency_rate: data.contingency_rate?.toString() || prev.contingency_rate,
          has_vat: data.has_vat ?? prev.has_vat,
          variation_notes: data.variation_notes || prev.variation_notes
        }))
        setExtractionStatus('success')
        toast.success('Contract data extracted successfully!')
      } else {
        setExtractionStatus('error')
        toast.error(result.error || 'Extraction failed')
      }
    } catch {
      setExtractionStatus('error')
      toast.error('Failed to process file')
    } finally {
      setIsExtracting(false)
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)

    const submitData = new FormData()
    Object.entries(formData).forEach(([key, value]) => {
      if (key === 'has_vat') {
        if (value) submitData.append(key, 'on')
      } else {
        submitData.append(key, value.toString())
      }
    })

    const result = await createProject(submitData)

    if (result.success) {
      toast.success(result.message)
      setOpen(false)
      // Reset form
      setFormData({
        contract_no: '',
        name: '',
        location: '',
        parent_scheme_name: '',
        client_division: '',
        approving_authority: '',
        award_date: '',
        duration_days: '',
        end_date_target: '',
        contract_value: '',
        contingency_rate: '10',
        has_vat: true,
        variation_notes: ''
      })
      setFileName(null)
      setExtractionStatus('idle')
    } else {
      toast.error(result.message)
    }
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-indigo-600 hover:bg-indigo-700 shadow-sm">
          <PlusCircle className="mr-2 h-4 w-4" />
          Initiate Project
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900">Initiate New Contract</DialogTitle>
          <DialogDescription>
            Upload an Award Letter for AI extraction, or enter details manually.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-5 py-4">

          {/* Smart Start Section */}
          <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100">
                <Sparkles className="h-4 w-4 text-indigo-600" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-800">Smart Start</h4>
                <p className="text-xs text-slate-500">Upload Award Letter for AI extraction</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              className="hidden"
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center py-6 px-4 rounded-lg border border-indigo-100 bg-white/60 cursor-pointer hover:bg-white/80 transition-colors"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="h-8 w-8 text-indigo-500 animate-spin mb-2" />
                  <p className="text-sm font-medium text-indigo-700">Analyzing Contract...</p>
                  <p className="text-xs text-slate-500">This may take a few seconds</p>
                </>
              ) : extractionStatus === 'success' ? (
                <>
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                  <p className="text-sm font-medium text-emerald-700">Data Extracted!</p>
                  <p className="text-xs text-slate-500">Review and edit below</p>
                </>
              ) : extractionStatus === 'error' ? (
                <>
                  <AlertCircle className="h-8 w-8 text-amber-500 mb-2" />
                  <p className="text-sm font-medium text-amber-700">Extraction Failed</p>
                  <p className="text-xs text-slate-500">Click to retry or enter manually</p>
                </>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-indigo-400 mb-2" />
                  <p className="text-sm font-medium text-slate-700">Drop PDF or click to upload</p>
                  <p className="text-xs text-slate-500">NWSDB Award Letter / Variation Order</p>
                </>
              )}
            </div>

            {fileName && (
              <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                <FileText className="h-3.5 w-3.5" />
                <span className="truncate">{fileName}</span>
              </div>
            )}
          </div>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="mx-4 flex-shrink text-xs text-slate-400 uppercase">Or enter manually</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          {/* Identity Section */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold text-slate-700">Contract No*</Label>
              <Input
                name="contract_no"
                placeholder="PP/RSC(NC)/2025/..."
                required
                value={formData.contract_no}
                onChange={(e) => handleInputChange('contract_no', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold text-slate-700">Zone / Location</Label>
              <Input
                name="location"
                placeholder="e.g. Anuradhapura West"
                required
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold text-slate-700">Project Scope / Name*</Label>
            <Textarea
              name="name"
              placeholder="Supply & Laying of uPVC pipes..."
              required
              rows={3}
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
            />
          </div>

          {/* New Fields Section */}
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-100 space-y-4">
            <h4 className="text-sm font-semibold text-slate-700">Contract Details</h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">Parent Scheme</Label>
                <Input
                  name="parent_scheme_name"
                  placeholder="Main project name"
                  value={formData.parent_scheme_name}
                  onChange={(e) => handleInputChange('parent_scheme_name', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Client Division</Label>
                <Input
                  name="client_division"
                  placeholder="RSC Anuradhapura"
                  value={formData.client_division}
                  onChange={(e) => handleInputChange('client_division', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Approving Authority</Label>
                <Input
                  name="approving_authority"
                  placeholder="DPC / MPC"
                  value={formData.approving_authority}
                  onChange={(e) => handleInputChange('approving_authority', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Timeline Section */}
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Calculator className="h-4 w-4 text-indigo-500" />
              <h4 className="font-medium text-sm text-indigo-900">Timeline Calculation</h4>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Award Date</Label>
                <Input
                  name="award_date"
                  type="date"
                  required
                  value={formData.award_date}
                  onChange={(e) => handleInputChange('award_date', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Duration (Days)</Label>
                <Input
                  name="duration_days"
                  type="number"
                  required
                  value={formData.duration_days}
                  onChange={(e) => handleInputChange('duration_days', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-indigo-600">Target Completion</Label>
                <Input
                  name="end_date_target"
                  type="date"
                  readOnly
                  className="bg-indigo-50 font-medium"
                  value={formData.end_date_target}
                />
              </div>
            </div>
          </div>

          {/* Financials Section */}
          <div className="grid grid-cols-3 gap-4 items-end">
            <div className="space-y-2 col-span-2">
              <Label>Base Contract Value (LKR)</Label>
              <Input
                name="contract_value"
                type="number"
                placeholder="45,000,000.00"
                step="0.01"
                required
                value={formData.contract_value}
                onChange={(e) => handleInputChange('contract_value', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Contingency %</Label>
              <Input
                name="contingency_rate"
                type="number"
                value={formData.contingency_rate}
                onChange={(e) => handleInputChange('contingency_rate', e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 rounded border border-slate-200 p-3">
            <Checkbox
              id="vat"
              name="has_vat"
              checked={formData.has_vat}
              onCheckedChange={(checked) => handleInputChange('has_vat', checked as boolean)}
            />
            <Label htmlFor="vat" className="cursor-pointer">Contract Subject to VAT?</Label>
          </div>

          {/* Variation Notes (shown if extracted) */}
          {formData.variation_notes && (
            <div className="space-y-2">
              <Label className="text-slate-700">Variation Notes</Label>
              <Textarea
                name="variation_notes"
                rows={2}
                value={formData.variation_notes}
                onChange={(e) => handleInputChange('variation_notes', e.target.value)}
              />
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" className="w-full md:w-auto bg-indigo-600" disabled={isLoading}>
              {isLoading ? "Creating Database Record..." : "Confirm & Create Project"}
            </Button>
          </div>

        </form>
      </DialogContent>
    </Dialog>
  )
}