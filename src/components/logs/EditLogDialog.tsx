'use client'

import { useState } from 'react'
import { updateDailyLog } from '@/app/dashboard/projects/[id]/logs/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Pencil } from "lucide-react"
import { ACTIVITY_TYPES } from '@/types/daily-logs'
import type { DailyLog } from '@/types/daily-logs'

export function EditLogDialog({ projectId, log }: { projectId: string, log: DailyLog }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        const result = await updateDailyLog(log.id, projectId, formData)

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
                <Button variant="outline" size="sm" className="text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit Log
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px]">
                <DialogHeader>
                    <DialogTitle>Edit Daily Log</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Weather Condition</Label>
                            <Select name="weather" defaultValue={log.weather_condition}>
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
                        <div className="space-y-2">
                            <Label>Activity Type</Label>
                            <Select name="activity_type" defaultValue={log.activity_type || ''}>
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
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Section / Chainage</Label>
                            <Input
                                name="section_chainage"
                                placeholder="e.g. Ch. 0+200 to 0+350"
                                defaultValue={log.section_chainage || ''}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Progress %</Label>
                            <Input
                                name="progress_percentage"
                                type="number"
                                min="0"
                                max="100"
                                step="1"
                                placeholder="0-100"
                                defaultValue={log.progress_percentage ?? ''}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Work Description</Label>
                        <Textarea
                            name="work_description"
                            defaultValue={log.work_description || ''}
                            required
                            rows={4}
                        />
                        <p className="text-[10px] text-slate-500 pt-1 pl-1">
                            Tip: Type @Name to mention a team member and notify them.
                        </p>
                    </div>

                    <Button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700">
                        {loading ? "Saving..." : "Update Log"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
