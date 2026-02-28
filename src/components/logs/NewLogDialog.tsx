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
import { PlusSquare, Copy } from "lucide-react"
import { format } from "date-fns"
import { ACTIVITY_TYPES } from '@/types/daily-logs'
import type { DailyLog } from '@/types/daily-logs'

export function NewLogDialog({
  projectId,
  defaultDate,
  previousLog,
}: {
  projectId: string
  defaultDate?: Date
  previousLog?: DailyLog | null
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // Pre-fill state for copy-previous feature
  const [prefill, setPrefill] = useState<{
    weather: string
    work_description: string
    activity_type: string
    section_chainage: string
  } | null>(null)

  const handleCopyPrevious = () => {
    if (previousLog) {
      setPrefill({
        weather: previousLog.weather_condition || 'sunny',
        work_description: previousLog.work_description || '',
        activity_type: previousLog.activity_type || '',
        section_chainage: previousLog.section_chainage || '',
      })
      setCopied(true)
      toast.success('Copied from previous log')
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData(event.currentTarget)
    const result = await createDailyLog(formData, projectId)

    if (result.success) {
      toast.success(result.message)
      setOpen(false)
      setPrefill(null)
      setCopied(false)
    } else {
      toast.error(result.message)
    }
    setLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setPrefill(null); setCopied(false) } }}>
      <DialogTrigger asChild>
        <Button className="bg-indigo-600 hover:bg-indigo-700">
          <PlusSquare className="mr-2 h-4 w-4" />
          Log Daily Progress
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Daily Site Report</DialogTitle>
            {previousLog && !copied && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyPrevious}
                className="text-xs text-indigo-600 hover:text-indigo-700"
              >
                <Copy className="mr-1 h-3 w-3" />
                Copy Previous Log
              </Button>
            )}
          </div>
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
              <Select name="weather" defaultValue={prefill?.weather ?? 'sunny'} key={`w-${copied}`}>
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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Activity Type</Label>
              <Select name="activity_type" defaultValue={prefill?.activity_type ?? ''} key={`a-${copied}`}>
                <SelectTrigger>
                  <SelectValue placeholder="Select activity..." />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Section / Chainage</Label>
              <Input
                name="section_chainage"
                placeholder="e.g. Ch. 0+200 to 0+350"
                defaultValue={prefill?.section_chainage ?? ''}
                key={`s-${copied}`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Progress %</Label>
            <Input
              name="progress_percentage"
              type="number"
              min="0"
              max="100"
              step="1"
              placeholder="Overall progress percentage (0-100)"
            />
          </div>

          <div className="space-y-2">
            <Label>Work Accomplished / Description</Label>
            <Textarea
              name="work_description"
              placeholder="Laid 40m pipe at section B..."
              required
              rows={4}
              defaultValue={prefill?.work_description ?? ''}
              key={`d-${copied}`}
            />
            <p className="text-[10px] text-slate-500 pt-1">
              Tip: Type @Name to mention a team member and notify them.
            </p>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Saving Report..." : "Save Log Entry"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}