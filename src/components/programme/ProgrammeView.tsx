'use client'

import { useState } from "react"
import { ProjectTask } from "@/app/dashboard/projects/[id]/programme/actions"
import { TaskTable } from "./TaskTable"
import { GanttChart } from "./GanttChart"
import { TaskFormDialog } from "./TaskFormDialog"
import { Button } from "@/components/ui/button"
import { Plus, List, BarChart3 } from "lucide-react"

type ViewMode = 'split' | 'table' | 'gantt'

export function ProgrammeView({
    tasks,
    projectId,
    projectStartDate,
    projectEndDate,
    isReadOnly = false,
}: {
    tasks: ProjectTask[]
    projectId: string
    projectStartDate: string | null
    projectEndDate: string | null
    isReadOnly?: boolean
}) {
    const [showAddDialog, setShowAddDialog] = useState(false)
    const [editingTask, setEditingTask] = useState<ProjectTask | null>(null)
    const [viewMode, setViewMode] = useState<ViewMode>('split')

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {/* View Mode Toggle */}
                    <div className="flex items-center bg-white border rounded-lg p-0.5 shadow-sm">
                        <button
                            onClick={() => setViewMode('table')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === 'table'
                                ? 'bg-indigo-100 text-indigo-700 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <List className="h-3.5 w-3.5" />
                            Table
                        </button>
                        <button
                            onClick={() => setViewMode('split')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === 'split'
                                ? 'bg-indigo-100 text-indigo-700 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <BarChart3 className="h-3.5 w-3.5" />
                            Split
                        </button>
                        <button
                            onClick={() => setViewMode('gantt')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === 'gantt'
                                ? 'bg-indigo-100 text-indigo-700 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            <BarChart3 className="h-3.5 w-3.5" />
                            Gantt
                        </button>
                    </div>
                </div>

                {!isReadOnly && (
                    <Button
                        onClick={() => { setEditingTask(null); setShowAddDialog(true) }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                        size="sm"
                    >
                        <Plus className="h-4 w-4 mr-1.5" />
                        Add Task
                    </Button>
                )}
            </div>

            {/* Empty State */}
            {tasks.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-16 text-center">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
                        <BarChart3 className="h-8 w-8 text-indigo-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-700 mb-2">No Tasks Yet</h3>
                    <p className="text-slate-500 mb-6 max-w-md mx-auto">
                        Start building your project programme by adding construction activities, milestones, and key dates.
                    </p>
                    {!isReadOnly && (
                        <Button
                            onClick={() => { setEditingTask(null); setShowAddDialog(true) }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                            <Plus className="h-4 w-4 mr-1.5" />
                            Add First Task
                        </Button>
                    )}
                </div>
            ) : (
                /* Main Content */
                <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                    {viewMode === 'table' && (
                        <TaskTable
                            tasks={tasks}
                            projectId={projectId}
                            onEdit={(task) => { setEditingTask(task); setShowAddDialog(true) }}
                            isReadOnly={isReadOnly}
                        />
                    )}

                    {viewMode === 'gantt' && (
                        <GanttChart
                            tasks={tasks}
                            projectStartDate={projectStartDate}
                            projectEndDate={projectEndDate}
                        />
                    )}

                    {viewMode === 'split' && (
                        <div className="flex divide-x divide-slate-200">
                            {/* Left: Task Table */}
                            <div className="w-[480px] shrink-0 overflow-auto max-h-[70vh]">
                                <TaskTable
                                    tasks={tasks}
                                    projectId={projectId}
                                    onEdit={(task) => { setEditingTask(task); setShowAddDialog(true) }}
                                    compact
                                    isReadOnly={isReadOnly}
                                />
                            </div>
                            {/* Right: Gantt Chart */}
                            <div className="flex-1 overflow-auto max-h-[70vh]">
                                <GanttChart
                                    tasks={tasks}
                                    projectStartDate={projectStartDate}
                                    projectEndDate={projectEndDate}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Add/Edit Dialog */}
            <TaskFormDialog
                open={showAddDialog}
                onOpenChange={setShowAddDialog}
                projectId={projectId}
                editingTask={editingTask}
                existingTasks={tasks}
            />
        </div>
    )
}
