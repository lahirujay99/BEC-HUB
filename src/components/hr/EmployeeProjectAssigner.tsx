'use client'

import { useState } from 'react'
import { assignEmployeeToProject, removeEmployeeAssignment, updateAssignmentStatus } from '@/lib/actions/employee-assignments'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { Trash2, Link as LinkIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import { format } from 'date-fns'

export interface ProjectAssignment {
    id: string
    project_id: string
    role_on_project: string | null
    assigned_from: string
    assigned_until: string | null
    is_active: boolean
    project: {
        name: string
    }
}

interface Project {
    id: string
    name: string
}

interface EmployeeProjectAssignerProps {
    employeeId: string
    activeProjects: Project[]
    currentAssignments: ProjectAssignment[]
    onAssignmentChange?: () => void
}

export function EmployeeProjectAssigner({
    employeeId,
    activeProjects,
    currentAssignments,
    onAssignmentChange
}: EmployeeProjectAssignerProps) {
    const [loading, setLoading] = useState(false)
    const [projectId, setProjectId] = useState<string>('')
    const [roleOnProject, setRoleOnProject] = useState('')
    const [assignedFrom, setAssignedFrom] = useState(new Date().toISOString().split('T')[0])
    const [assignedUntil, setAssignedUntil] = useState('')

    const availableProjects = activeProjects.filter(
        p => !currentAssignments.some(a => a.project_id === p.id)
    )

    async function handleAssign(e: React.FormEvent) {
        e.preventDefault()
        if (!projectId) return toast.error("Please select a project")

        setLoading(true)
        const result = await assignEmployeeToProject({
            employee_id: employeeId,
            project_id: projectId,
            role_on_project: roleOnProject,
            assigned_from: assignedFrom,
            assigned_until: assignedUntil || undefined
        })

        if (result.success) {
            toast.success(result.message)
            setProjectId('')
            setRoleOnProject('')
            setAssignedUntil('')
            if (onAssignmentChange) onAssignmentChange()
        } else {
            toast.error(result.error)
        }
        setLoading(false)
    }

    async function handleRemove(assignmentId: string) {
        if (!confirm("Remove this employee from the project? This action cannot be undone.")) return

        const result = await removeEmployeeAssignment(assignmentId)
        if (result.success) {
            toast.success(result.message)
            if (onAssignmentChange) onAssignmentChange()
        } else {
            toast.error(result.error)
        }
    }

    async function handleToggle(assignmentId: string, isActive: boolean) {
        const result = await updateAssignmentStatus(assignmentId, isActive)
        if (result.success) {
            toast.success("Assignment status updated")
            if (onAssignmentChange) onAssignmentChange()
        } else {
            toast.error(result.error)
        }
    }

    return (
        <div className="space-y-6">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <LinkIcon className="h-4 w-4 text-primary" />
                    Assign to Project
                </h4>

                <form onSubmit={handleAssign} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                    <div className="space-y-2 lg:col-span-2">
                        <Label className="text-xs">Project</Label>
                        <Select value={projectId} onValueChange={setProjectId} required>
                            <SelectTrigger>
                                <SelectValue placeholder="Select project" />
                            </SelectTrigger>
                            <SelectContent>
                                {availableProjects.map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                ))}
                                {availableProjects.length === 0 && (
                                    <SelectItem value="none" disabled>No available projects</SelectItem>
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-xs">Role / Trade</Label>
                        <Input
                            placeholder="e.g. Lead Mason"
                            value={roleOnProject}
                            onChange={(e) => setRoleOnProject(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-xs">Start Date</Label>
                        <Input
                            type="date"
                            value={assignedFrom}
                            onChange={(e) => setAssignedFrom(e.target.value)}
                            required
                        />
                    </div>

                    <Button type="submit" disabled={loading || !projectId} className="w-full bg-primary hover:bg-primary-hover text-primary-foreground">
                        {loading ? "Assigning..." : "Assign"}
                    </Button>
                </form>
            </div>

            <div className="space-y-3">
                <h4 className="font-semibold text-slate-800">Current Assignments ({currentAssignments.length})</h4>

                {currentAssignments.length > 0 ? (
                    <div className="grid gap-3">
                        {currentAssignments.map(assignment => (
                            <div key={assignment.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                                <div>
                                    <div className="font-bold text-slate-900">{assignment.project.name}</div>
                                    <div className="text-sm text-slate-500 flex items-center gap-2 mt-0.5">
                                        <span className="font-medium text-slate-700">{assignment.role_on_project || 'Unspecified Role'}</span>
                                        <span>&bull;</span>
                                        <span>Since {format(new Date(assignment.assigned_from), 'MMM d, yyyy')}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor={`status-${assignment.id}`} className="text-xs text-slate-500 cursor-pointer">
                                            {assignment.is_active ? 'Active' : 'Inactive'}
                                        </Label>
                                        <Switch
                                            id={`status-${assignment.id}`}
                                            checked={assignment.is_active}
                                            onCheckedChange={(checked) => handleToggle(assignment.id, checked)}
                                        />
                                    </div>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleRemove(assignment.id)}
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center p-6 border border-dashed border-slate-300 rounded-xl text-slate-500">
                        This employee is not currently assigned to any projects.
                    </div>
                )}
            </div>
        </div>
    )
}
