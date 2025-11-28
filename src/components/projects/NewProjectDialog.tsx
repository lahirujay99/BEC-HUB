'use client'

import { useState } from "react"
import { createProject } from "@/app/dashboard/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { PlusCircle, Calculator } from "lucide-react"

export function NewProjectDialog() {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // Simple Auto-calc logic
  const [startDate, setStartDate] = useState("")
  const [days, setDays] = useState(0)

  // When date or days change, auto-calculate End Date
  function calculateEnd() {
    if (!startDate || !days) return ""
    const date = new Date(startDate)
    date.setDate(date.getDate() + Number(days))
    return date.toISOString().split('T')[0] // Returns YYYY-MM-DD
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await createProject(formData)

    if (result.success) {
      toast.success(result.message)
      setOpen(false) // Close modal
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
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900">Initiate New Contract</DialogTitle>
          <DialogDescription>
            Enter details exactly as they appear on the NWSDB Letter of Award.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-5 py-4">
          
          {/* Identity Section */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-semibold text-slate-700">Contract No*</Label>
              <Input name="contract_no" placeholder="PP/RSC(NC)/2025/..." required />
            </div>
            <div className="space-y-2">
              <Label className="font-semibold text-slate-700">Zone / Location</Label>
              <Input name="location" placeholder="e.g. Anuradhapura West" required />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold text-slate-700">Project Scope / Name*</Label>
            <Textarea name="name" placeholder="Supply & Laying of uPVC pipes..." required rows={3} />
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
                   onChange={(e) => setStartDate(e.target.value)} 
                 />
               </div>
               <div className="space-y-2">
                 <Label>Duration (Days)</Label>
                 <Input 
                   name="duration_days" 
                   type="number" 
                   required 
                   onChange={(e) => setDays(Number(e.target.value))}
                 />
               </div>
               <div className="space-y-2">
                 <Label className="text-indigo-600">Target Completion</Label>
                 <Input 
                   name="end_date_target" 
                   type="date" 
                   readOnly 
                   className="bg-indigo-50 font-medium"
                   // This field can be read-only since it's calc'd, 
                   // or standard input if you prefer manual override. 
                   // Let's rely on simple state for now.
                   value={calculateEnd()}
                 />
               </div>
             </div>
          </div>

          {/* Financials Section */}
          <div className="grid grid-cols-3 gap-4 items-end">
            <div className="space-y-2 col-span-2">
              <Label>Base Contract Value (LKR)</Label>
              <Input name="contract_value" type="number" placeholder="45,000,000.00" step="0.01" required />
            </div>
            
            <div className="space-y-2">
              <Label>Contingency %</Label>
              <Input name="contingency_rate" type="number" defaultValue={10} />
            </div>
          </div>
          
          <div className="flex items-center space-x-2 rounded border border-slate-200 p-3">
            <Checkbox id="vat" name="has_vat" defaultChecked />
            <Label htmlFor="vat" className="cursor-pointer">Contract Subject to VAT?</Label>
          </div>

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