'use client'

import { useState } from 'react'
import { giveAdvance } from '@/app/dashboard/hr/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Banknote } from "lucide-react"

type Profile = { id: string; full_name: string; role: string }

export function AdvanceDialog({ employees, projects }: { employees: Profile[], projects: { id: string, name: string }[] }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await giveAdvance(formData)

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
          <Banknote className="mr-2 h-4 w-4" />
          Give Salary Advance
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Record Salary Advance</DialogTitle>
          <DialogDescription>
            This will be logged in the permanent audit trail.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">

          <div className="space-y-2">
            <Label>Select Employee</Label>
            <Select name="employee_id" required>
              <SelectTrigger>
                <SelectValue placeholder="Search employee..." />
              </SelectTrigger>
              <SelectContent className="max-h-[200px]">
                {employees.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Project (Optional)</Label>
            <Select name="project_id">
              <SelectTrigger>
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None / Office</SelectItem>
                {projects.map((proj) => (
                  <SelectItem key={proj.id} value={proj.id}>
                    {proj.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Amount (LKR)</Label>
            <Input name="amount" type="number" required placeholder="5000" />
          </div>

          <div className="space-y-2">
            <Label>Notes / Reason</Label>
            <Textarea name="notes" placeholder="e.g. Medical emergency" />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Recording..." : "Confirm Payment"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}