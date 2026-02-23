'use client'

import { useState } from 'react'
import { createUser } from '@/app/dashboard/hr/actions'
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { UserPlus } from "lucide-react"

export function CreateUserDialog({ projects }: { projects: { id: string, name: string }[] }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [role, setRole] = useState('laborer')
    const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set())

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        formData.set('role', role)

        // Pass the selected projects robustly
        if (role === 'auditor') {
            formData.set('project_ids', JSON.stringify(Array.from(selectedProjects)))
        }

        const result = await createUser(formData)

        if (result.success) {
            toast.success(result.message)
            setOpen(false)
            // Reset form state optionally
            setSelectedProjects(new Set())
            setRole('laborer')
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    const toggleProject = (projectId: string) => {
        setSelectedProjects(prev => {
            const next = new Set(prev)
            if (next.has(projectId)) {
                next.delete(projectId)
            } else {
                next.add(projectId)
            }
            return next
        })
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-indigo-600 hover:bg-indigo-700">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Create User
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Create New User</DialogTitle>
                    <DialogDescription>
                        Add an employee, editor, or guest auditor into the system.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid gap-4">
                        <div className="space-y-2">
                            <Label>Full Name*</Label>
                            <Input name="full_name" placeholder="John Doe" required />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Email*</Label>
                                <Input name="email" type="email" placeholder="john@example.com" required />
                            </div>
                            <div className="space-y-2">
                                <Label>Temporary Password*</Label>
                                <Input name="password" type="password" required minLength={6} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Role*</Label>
                            <Select value={role} onValueChange={setRole} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select platform role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="editor">Editor (Full Access)</SelectItem>
                                    <SelectItem value="laborer">Laborer (Mobile App / Basic)</SelectItem>
                                    <SelectItem value="viewer">Viewer (Read Only)</SelectItem>
                                    <SelectItem value="auditor">Auditor (Guest Silo)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {role === 'auditor' && (
                            <div className="space-y-3 p-4 border border-indigo-100 bg-indigo-50/50 rounded-lg">
                                <div className="space-y-1">
                                    <Label className="text-indigo-900">Project Permissions</Label>
                                    <p className="text-xs text-indigo-700/80">Select which projects this auditor can view.</p>
                                </div>

                                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                    {projects.length > 0 ? projects.map((project) => (
                                        <div key={project.id} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`project-${project.id}`}
                                                checked={selectedProjects.has(project.id)}
                                                onCheckedChange={() => toggleProject(project.id)}
                                            />
                                            <label
                                                htmlFor={`project-${project.id}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer text-slate-700"
                                            >
                                                {project.name}
                                            </label>
                                        </div>
                                    )) : (
                                        <p className="text-sm text-slate-500 italic">No active projects found.</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100">
                        <Button type="submit" disabled={loading} className="w-full bg-indigo-600">
                            {loading ? "Creating Account..." : "Create Account"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
