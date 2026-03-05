'use client'

import { useState } from 'react'
import { createUser } from '@/app/dashboard/hr/actions'
import { Button } from "@/components/ui/button"
import {
    ResponsiveDialog as Dialog, ResponsiveDialogContent as DialogContent, ResponsiveDialogDescription as DialogDescription, ResponsiveDialogHeader as DialogHeader, ResponsiveDialogTitle as DialogTitle, ResponsiveDialogTrigger as DialogTrigger,
} from "@/components/ui/responsive-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { UserPlus, Building2, Briefcase } from "lucide-react"

type Project = { id: string, name: string }
type Department = { id: string, name: string }
type Designation = { id: string, title: string }

interface CreateUserDialogProps {
    projects: Project[]
    departments: Department[]
    designations: Designation[]
}

export function CreateUserDialog({ projects, departments, designations }: CreateUserDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    // Form state
    const [role, setRole] = useState('laborer')
    const [departmentId, setDepartmentId] = useState<string>('')
    const [designationId, setDesignationId] = useState<string>('')
    const [employmentType, setEmploymentType] = useState('permanent')
    const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set())

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setLoading(true)

        const formData = new FormData(event.currentTarget)
        formData.set('role', role)

        if (departmentId) formData.set('department_id', departmentId)
        if (designationId) formData.set('designation_id', designationId)
        formData.set('employment_type', employmentType)

        // Pass the selected projects robustly
        if (role === 'auditor') {
            formData.set('project_ids', JSON.stringify(Array.from(selectedProjects)))
        }

        const result = await createUser(formData)

        if (result.success) {
            toast.success(result.message)
            setOpen(false)
            setSelectedProjects(new Set())
            setRole('laborer')
            setDepartmentId('')
            setDesignationId('')
            setEmploymentType('permanent')
            // Don't need to manually clear form fields like email/password due to form auto-reset via FormData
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
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Create New User</DialogTitle>
                    <DialogDescription>
                        Add a new employee or system user. Their profile will be created automatically.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 py-4" autoComplete="off">

                    {/* SECTION: Account & Access */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b">
                            <UserPlus className="h-4 w-4 text-indigo-500" />
                            <h3 className="text-sm font-semibold text-slate-900">Account & Access</h3>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Select Role*</Label>
                                <Select value={role} onValueChange={setRole} required>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select platform role" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="editor">Editor (Admin)</SelectItem>
                                        <SelectItem value="executive">Executive (Read-All)</SelectItem>
                                        <SelectItem value="laborer">Employee / Laborer</SelectItem>
                                        <SelectItem value="viewer">Viewer</SelectItem>
                                        <SelectItem value="auditor">Auditor (Guest)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Email*</Label>
                                <Input name="email" type="email" placeholder="john@example.com" autoComplete="off" required />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Full Name*</Label>
                                <Input name="full_name" placeholder="John Doe" autoComplete="off" required />
                            </div>
                            <div className="space-y-2">
                                {/* Dynamic Auth Section based on Role */}
                                {['laborer', 'viewer'].includes(role) ? (
                                    <>
                                        <Label>Temporary Password*</Label>
                                        <Input name="password" type="password" placeholder="Min 6 characters" autoComplete="new-password" required minLength={6} />
                                    </>
                                ) : (
                                    <>
                                        <Label>Authentication</Label>
                                        <div className="h-10 px-3 py-2 bg-indigo-50/50 border border-indigo-100 rounded-md text-sm text-indigo-700 font-medium flex items-center">
                                            Invitation code will be sent to their email
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Auditor Project Selection */}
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
                                                className="text-sm font-medium leading-none -disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer text-slate-700"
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

                    {/* SECTION: Employee Details */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b">
                            <Building2 className="h-4 w-4 text-indigo-500" />
                            <h3 className="text-sm font-semibold text-slate-900">Employee Details (Optional)</h3>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Phone Number</Label>
                                <Input name="phone" placeholder="+94 77 123 4567" autoComplete="off" />
                            </div>
                            <div className="space-y-2">
                                <Label>NIC Number</Label>
                                <Input name="nic_number" placeholder="199012345678" autoComplete="off" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Residential Address</Label>
                            <Input name="address" placeholder="123 Main St, Colombo" autoComplete="off" />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Department</Label>
                                <Select value={departmentId} onValueChange={setDepartmentId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select department" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        {departments.map(dept => (
                                            <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Designation / Title</Label>
                                <Select value={designationId} onValueChange={setDesignationId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select title" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        {designations.map(desig => (
                                            <SelectItem key={desig.id} value={desig.id}>{desig.title}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Employment Type</Label>
                                <Select value={employmentType} onValueChange={setEmploymentType}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="permanent">Permanent</SelectItem>
                                        <SelectItem value="contract">Contract</SelectItem>
                                        <SelectItem value="casual">Casual</SelectItem>
                                        <SelectItem value="intern">Intern</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} className="mr-3">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-indigo-600 w-32">
                            {loading ? "Creating..." : "Create User"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
