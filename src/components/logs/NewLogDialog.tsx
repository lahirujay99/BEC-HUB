'use client'

import { useState } from 'react'
import { createDailyLog } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { PlusSquare, Sun, CloudRain, CloudLightning } from "lucide-react"

import { format } from "date-fns"

export function NewLogDialog({ projectId, defaultDate }: { projectId: string, defaultDate?: Date }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await createDailyLog(formData, projectId)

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
          <PlusSquare className="mr-2 h-4 w-4" />
          Log Daily Progress
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Daily Site Report</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                name="date"
                type="date"
                required
                defaultValue={defaultDate ? format(defaultDate, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')}
                max={format(new Date(), 'yyyy-MM-dd')}
              />
            </div>
            <div className="space-y-2">
              <Label>Weather Condition</Label>
              <Select name="weather" defaultValue="sunny">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sunny">Sunny (Work Normal)</SelectItem>
                  <SelectItem value="cloudy">Cloudy</SelectItem>
                  <SelectItem value="light_rain">Light Rain</SelectItem>
                  <SelectItem value="heavy_rain">Heavy Rain (Halts Work)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Work Accomplished / Description</Label>
            <Textarea name="work_description" placeholder="Laid 40m pipe at section B..." required rows={4} />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Saving Report..." : "Save Log Entry"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}