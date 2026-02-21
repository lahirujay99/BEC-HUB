'use client'

import { useState } from "react"
import { ProjectTask } from "@/app/dashboard/projects/[id]/programme/actions"
import { deleteTask, updateTaskProgress } from "@/app/dashboard/projects/[id]/programme/actions"
import { format, parseISO } from "date-fns"
import {
    Pencil,
    Trash2,
    Diamond,
    ChevronUp,
    ChevronDown,
    MoreHorizontal,
} from "lucide-react"

export function TaskTable({
    tasks,
    projectId,
    onEdit,
    compact = false,
}: {
    tasks: ProjectTask[]
    projectId: string
    onEdit: (task: ProjectTask) => void
    compact?: boolean
}) {
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [expandedId, setExpandedId] = useState<string | null>(null)

    const handleDelete = async (taskId: string) => {
        if (!confirm('Are you sure you want to delete this task?')) return
        setDeletingId(taskId)
        await deleteTask(taskId, projectId)
        setDeletingId(null)
    }

    const handleProgressChange = async (taskId: string, progress: number) => {
        await updateTaskProgress(taskId, projectId, progress)
    }

    const formatDate = (dateStr: string) => {
        try {
            return format(parseISO(dateStr), 'dd MMM yy')
        } catch {
            return dateStr
        }
    }

    return (
        <div className="w-full">
            <table className="w-full text-sm">
                <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="text-left py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider w-10">
                            #
                        </th>
                        <th className="text-left py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider">
                            Task Name
                        </th>
                        {!compact && (
                            <th className="text-center py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider w-20">
                                Duration
                            </th>
                        )}
                        <th className="text-left py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider w-24">
                            Start
                        </th>
                        <th className="text-left py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider w-24">
                            Finish
                        </th>
                        {!compact && (
                            <th className="text-center py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider w-24">
                                Progress
                            </th>
                        )}
                        <th className="text-center py-2.5 px-3 font-semibold text-slate-600 text-xs uppercase tracking-wider w-16">

                        </th>
                    </tr>
                </thead>
                <tbody>
                    {tasks.map((task, idx) => (
                        <tr
                            key={task.id}
                            className={`
                border-b border-slate-100 transition-colors
                ${task.is_milestone ? 'bg-amber-50/50' : 'hover:bg-slate-50'}
                ${deletingId === task.id ? 'opacity-50' : ''}
              `}
                            style={{ height: '40px' }}
                        >
                            {/* ID */}
                            <td className="py-2 px-3 text-slate-400 font-mono text-xs">
                                {idx + 1}
                            </td>

                            {/* Task Name */}
                            <td className="py-2 px-3">
                                <div className="flex items-center gap-2">
                                    {task.is_milestone && (
                                        <Diamond className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
                                    )}
                                    <span className={`font-medium truncate ${task.is_milestone
                                            ? 'text-slate-800 font-semibold'
                                            : 'text-slate-700'
                                        }`}>
                                        {task.task_name}
                                    </span>
                                </div>
                            </td>

                            {/* Duration */}
                            {!compact && (
                                <td className="py-2 px-3 text-center text-slate-500">
                                    {task.is_milestone ? (
                                        <span className="text-amber-600 font-medium">0 days</span>
                                    ) : (
                                        <span>{task.duration_days} days</span>
                                    )}
                                </td>
                            )}

                            {/* Start */}
                            <td className="py-2 px-3 text-slate-500 font-mono text-xs">
                                {formatDate(task.start_date)}
                            </td>

                            {/* Finish */}
                            <td className={`py-2 px-3 font-mono text-xs ${task.is_milestone ? 'text-slate-800 font-bold' : 'text-slate-500'
                                }`}>
                                {formatDate(task.end_date)}
                            </td>

                            {/* Progress */}
                            {!compact && (
                                <td className="py-2 px-3">
                                    {!task.is_milestone && (
                                        <div className="flex items-center gap-2">
                                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all ${task.progress >= 100
                                                            ? 'bg-emerald-500'
                                                            : task.progress >= 50
                                                                ? 'bg-indigo-500'
                                                                : 'bg-amber-500'
                                                        }`}
                                                    style={{ width: `${task.progress}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-slate-500 w-8 text-right">
                                                {task.progress}%
                                            </span>
                                        </div>
                                    )}
                                </td>
                            )}

                            {/* Actions */}
                            <td className="py-2 px-3">
                                <div className="flex items-center justify-center gap-1">
                                    <button
                                        onClick={() => onEdit(task)}
                                        className="p-1 rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 transition-colors"
                                        title="Edit task"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(task.id)}
                                        disabled={deletingId === task.id}
                                        className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                                        title="Delete task"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
