'use client'

import { useState, useEffect } from "react"
import { ProjectTask, createTask, updateTask, TaskFormData } from "@/app/dashboard/projects/[id]/programme/actions"
import {
    ResponsiveDialog as Dialog,
    ResponsiveDialogContent as DialogContent,
    ResponsiveDialogHeader as DialogHeader,
    ResponsiveDialogTitle as DialogTitle,
} from "@/components/ui/responsive-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { differenceInDays, parseISO, addDays, format } from "date-fns"
import { Diamond, Loader2 } from "lucide-react"

export function TaskFormDialog({
    open,
    onOpenChange,
    projectId,
    editingTask,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    projectId: string
    editingTask: ProjectTask | null
}) {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [taskName, setTaskName] = useState('')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')
    const [durationDays, setDurationDays] = useState(0)
    const [isMilestone, setIsMilestone] = useState(false)
    const [progress, setProgress] = useState(0)
    const [notes, setNotes] = useState('')

    const isEditing = !!editingTask

    // Reset form when dialog opens/closes or editingTask changes
    useEffect(() => {
        if (open && editingTask) {
            setTaskName(editingTask.task_name)
            setStartDate(editingTask.start_date)
            setEndDate(editingTask.end_date)
            setDurationDays(editingTask.duration_days)
            setIsMilestone(editingTask.is_milestone)
            setProgress(editingTask.progress)
            setNotes(editingTask.notes || '')
            setError(null)
        } else if (open && !editingTask) {
            setTaskName('')
            setStartDate('')
            setEndDate('')
            setDurationDays(0)
            setIsMilestone(false)
            setProgress(0)
            setNotes('')
            setError(null)
        }
    }, [open, editingTask])

    // Auto-calculate duration when dates change
    const handleStartDateChange = (val: string) => {
        setStartDate(val)
        if (val && endDate) {
            const days = differenceInDays(parseISO(endDate), parseISO(val))
            setDurationDays(Math.max(0, days))
        }
    }

    const handleEndDateChange = (val: string) => {
        setEndDate(val)
        if (startDate && val) {
            const days = differenceInDays(parseISO(val), parseISO(startDate))
            setDurationDays(Math.max(0, days))
        }
    }

    const handleDurationChange = (val: number) => {
        setDurationDays(val)
        if (startDate) {
            const newEnd = addDays(parseISO(startDate), val)
            setEndDate(format(newEnd, 'yyyy-MM-dd'))
        }
    }

    const handleMilestoneToggle = (checked: boolean) => {
        setIsMilestone(checked)
        if (checked) {
            setDurationDays(0)
            if (startDate) {
                setEndDate(startDate)
            }
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        if (!taskName.trim()) {
            setError('Task name is required')
            return
        }
        if (!startDate) {
            setError('Start date is required')
            return
        }
        if (!isMilestone && !endDate) {
            setError('End date is required')
            return
        }

        setLoading(true)

        const data: TaskFormData = {
            task_name: taskName.trim(),
            start_date: startDate,
            end_date: isMilestone ? startDate : endDate,
            duration_days: isMilestone ? 0 : durationDays,
            is_milestone: isMilestone,
            progress: isMilestone ? 0 : progress,
            notes: notes || undefined,
        }

        try {
            let result
            if (isEditing) {
                result = await updateTask(editingTask.id, projectId, data)
            } else {
                result = await createTask(projectId, data)
            }

            if (result.success) {
                onOpenChange(false)
            } else {
                setError(result.message || 'Something went wrong')
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Something went wrong'
            setError(message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold text-slate-800">
                        {isEditing ? 'Edit Task' : 'Add New Task'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-5 mt-2">
                    {/* Error */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
                            {error}
                        </div>
                    )}

                    {/* Task Name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="task_name" className="text-sm font-medium text-slate-700">
                            Task Name *
                        </Label>
                        <Input
                            id="task_name"
                            value={taskName}
                            onChange={(e) => setTaskName(e.target.value)}
                            placeholder="e.g., Construction of culvert & bridge crossings"
                            className="border-slate-300 focus:border-indigo-500"
                        />
                    </div>

                    {/* Milestone Toggle */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => handleMilestoneToggle(!isMilestone)}
                            className={`
                flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all
                ${isMilestone
                                    ? 'bg-amber-50 border-amber-300 text-amber-700'
                                    : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                                }
              `}
                        >
                            <Diamond className={`h-4 w-4 ${isMilestone ? 'fill-amber-500 text-amber-500' : ''}`} />
                            Milestone
                        </button>
                        {isMilestone && (
                            <span className="text-xs text-amber-600">
                                Zero duration — marks a key project date
                            </span>
                        )}
                    </div>

                    {/* Dates Row */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="start_date" className="text-sm font-medium text-slate-700">
                                Start Date *
                            </Label>
                            <Input
                                id="start_date"
                                type="date"
                                value={startDate}
                                onChange={(e) => handleStartDateChange(e.target.value)}
                                className="border-slate-300 focus:border-indigo-500"
                            />
                        </div>

                        {!isMilestone && (
                            <>
                                <div className="space-y-1.5">
                                    <Label htmlFor="end_date" className="text-sm font-medium text-slate-700">
                                        End Date *
                                    </Label>
                                    <Input
                                        id="end_date"
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => handleEndDateChange(e.target.value)}
                                        className="border-slate-300 focus:border-indigo-500"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="duration" className="text-sm font-medium text-slate-700">
                                        Duration (days)
                                    </Label>
                                    <Input
                                        id="duration"
                                        type="number"
                                        min={0}
                                        value={durationDays}
                                        onChange={(e) => handleDurationChange(Number(e.target.value))}
                                        className="border-slate-300 focus:border-indigo-500"
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {/* Progress */}
                    {!isMilestone && (
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="progress" className="text-sm font-medium text-slate-700">
                                    Progress
                                </Label>
                                <span className="text-sm font-semibold text-indigo-600">{progress}%</span>
                            </div>
                            <input
                                id="progress"
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={progress}
                                onChange={(e) => setProgress(Number(e.target.value))}
                                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>Not Started</span>
                                <span>Complete</span>
                            </div>
                        </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="notes" className="text-sm font-medium text-slate-700">
                            Notes <span className="text-slate-400 font-normal">(optional)</span>
                        </Label>
                        <textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Additional details, dependencies, constraints..."
                            rows={2}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-2 border-t">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            className="text-slate-500"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[100px]"
                        >
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : isEditing ? (
                                'Save Changes'
                            ) : (
                                'Add Task'
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
