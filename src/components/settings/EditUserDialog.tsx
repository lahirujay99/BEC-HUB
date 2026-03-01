'use client'

import { useState, useEffect } from "react"
import { Edit } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"

// Shared Actions
import { updateUserProfile } from "@/app/dashboard/settings/actions"
import { createClient } from "@/utils/supabase/client"

// Types
type Profile = {
    id: string
    full_name: string
    role: string
    created_at: string
    phone?: string | null
    nic_number?: string | null
    address?: string | null
    date_of_birth?: string | null
    department_id?: string | null
    designation_id?: string | null
    employment_type?: string | null
}

type Project = {
    id: string
    name: string
}

type Department = { id: string, name: string }
type Designation = { id: string, title: string }

interface EditUserDialogProps {
    user: Profile
    activeProjects: Project[]
    departments: Department[]
    designations: Designation[]
}

export function EditUserDialog({ user, activeProjects, departments, designations }: EditUserDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Form State
    const [fullName, setFullName] = useState(user.full_name || "")
    const [role, setRole] = useState(user.role || "")

    // Additional Profile State
    const [phone, setPhone] = useState(user.phone || "")
    const [nicNumber, setNicNumber] = useState(user.nic_number || "")
    const [dateOfBirth, setDateOfBirth] = useState(user.date_of_birth || "")
    const [address, setAddress] = useState(user.address || "")
    const [departmentId, setDepartmentId] = useState<string>(user.department_id || "")
    const [designationId, setDesignationId] = useState<string>(user.designation_id || "")
    const [employmentType, setEmploymentType] = useState(user.employment_type || "permanent")

    // Auditor Projects State
    const [selectedProjects, setSelectedProjects] = useState<string[]>([])
    const [fetchingProjects, setFetchingProjects] = useState(false)
    const supabase = createClient()

    // Load existing assigned projects if the user was ALREADY an auditor
    useEffect(() => {
        async function getAssignedProjects() {
            if (user.role === 'auditor') {
                setFetchingProjects(true)
                const { data } = await supabase
                    .from('employee_project_assignments')
                    .select('project_id')
                    .eq('employee_id', user.id)
                    .eq('is_active', true)

                if (data) {
                    setSelectedProjects(data.map(p => p.project_id))
                }
                setFetchingProjects(false)
            }
        }

        if (open) {
            getAssignedProjects()
            // Reset state on open
            setFullName(user.full_name || "")
            setRole(user.role || "")
            setPhone(user.phone || "")
            setNicNumber(user.nic_number || "")
            setDateOfBirth(user.date_of_birth || "")
            setAddress(user.address || "")
            setDepartmentId(user.department_id || "")
            setDesignationId(user.designation_id || "")
            setEmploymentType(user.employment_type || "permanent")
            setError(null)
        }
    }, [open, user, supabase])

    const toggleProject = (projectId: string) => {
        setSelectedProjects(prev =>
            prev.includes(projectId)
                ? prev.filter(id => id !== projectId)
                : [...prev, projectId]
        )
    }

    async function handleSave(e: React.FormEvent) {
        e.preventDefault()
        if (fullName.trim().length < 2) {
            setError("Name must be at least 2 characters.")
            return
        }

        try {
            setLoading(true)
            setError(null)

            const additionalData = {
                phone: phone || null,
                nic_number: nicNumber || null,
                date_of_birth: dateOfBirth || null,
                address: address || null,
                department_id: departmentId || null,
                designation_id: designationId || null,
                employment_type: employmentType || null
            }

            const result = await updateUserProfile(user.id, fullName, role, selectedProjects, additionalData)

            if (!result.success) {
                throw new Error(result.error)
            }

            setOpen(false)
        } catch (error: unknown) {
            const err = error as Error
            setError(err.message || "Failed to update user profile.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50">
                    <Edit className="h-4 w-4" />
                    <span className="sr-only">Edit User</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit Profile & Access</DialogTitle>
                    <DialogDescription>
                        Update user details and system-wide roles.
                    </DialogDescription>
                </DialogHeader>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm font-medium">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSave} className="space-y-6 pt-4">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="fullName">Full Name <span className="text-red-500">*</span></Label>
                            <Input
                                id="fullName"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="John Doe"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="role">System Role <span className="text-red-500">*</span></Label>
                            <Select value={role} onValueChange={setRole}>
                                <SelectTrigger id="role">
                                    <SelectValue placeholder="Select a role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="editor">Editor (Admin)</SelectItem>
                                    <SelectItem value="auditor">Guest Auditor</SelectItem>
                                    <SelectItem value="executive">Executive (Read-All)</SelectItem>
                                    <SelectItem value="laborer">Field Laborer</SelectItem>
                                    <SelectItem value="viewer">Viewer (Read-Only)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Employee Details */}
                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input
                                id="phone"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="+94 77 123 4567"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="nic">NIC Number</Label>
                            <Input
                                id="nic"
                                value={nicNumber}
                                onChange={(e) => setNicNumber(e.target.value)}
                                placeholder="199012345678"
                            />
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="address">Address</Label>
                            <Input
                                id="address"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="123 Main St, City"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="dob">Date of Birth</Label>
                            <Input
                                id="dob"
                                type="date"
                                value={dateOfBirth}
                                onChange={(e) => setDateOfBirth(e.target.value)}
                            />
                        </div>

                        {/* Organization */}
                        <div className="space-y-2">
                            <Label htmlFor="department">Department</Label>
                            <Select value={departmentId} onValueChange={setDepartmentId}>
                                <SelectTrigger id="department">
                                    <SelectValue placeholder="Select department" />
                                </SelectTrigger>
                                <SelectContent>
                                    {departments.map(dept => (
                                        <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="designation">Designation</Label>
                            <Select value={designationId} onValueChange={setDesignationId}>
                                <SelectTrigger id="designation">
                                    <SelectValue placeholder="Select designation" />
                                </SelectTrigger>
                                <SelectContent>
                                    {designations.map(desig => (
                                        <SelectItem key={desig.id} value={desig.id}>{desig.title}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="employmentType">Employment Type</Label>
                            <Select value={employmentType} onValueChange={setEmploymentType}>
                                <SelectTrigger id="employmentType">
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

                    {/* AUDITOR PROJECT ASSIGNMENT */}
                    {role === 'auditor' && (
                        <div className="space-y-3 pt-4 border-t border-slate-100">
                            <div>
                                <Label className="text-base text-slate-800">Assign to Projects</Label>
                                <p className="text-xs text-slate-500 mt-1">
                                    Select which active projects this Auditor is allowed to view. Without explicit permission, they cannot see any records.
                                </p>
                            </div>

                            {fetchingProjects ? (
                                <div className="text-xs italic text-slate-400">Loading current permissions...</div>
                            ) : (
                                <div className="max-h-[160px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                                    {activeProjects.map(project => {
                                        const isSelected = selectedProjects.includes(project.id)
                                        return (
                                            <div
                                                key={project.id}
                                                onClick={() => toggleProject(project.id)}
                                                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all duration-200 ${isSelected
                                                    ? 'border-indigo-500 bg-indigo-50'
                                                    : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                                                    }`}
                                            >
                                                <span className={`text-sm font-medium ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>
                                                    {project.name}
                                                </span>
                                                {isSelected && (
                                                    <Badge className="bg-indigo-500 hover:bg-indigo-600">Assigned</Badge>
                                                )}
                                            </div>
                                        )
                                    })}
                                    {activeProjects.length === 0 && (
                                        <div className="text-sm text-slate-500 italic p-2 bg-slate-50 rounded-lg text-center">
                                            No active projects available to assign.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter className="pt-6">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                            {loading ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>

                </form>
            </DialogContent>
        </Dialog>
    )
}
