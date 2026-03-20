'use client'

import { useState, useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { CreateUserDialog } from "@/components/hr/CreateUserDialog"
import { EditUserDialog } from "@/components/settings/EditUserDialog"
import { DeleteUserDialog } from "@/components/settings/DeleteUserDialog"
import { ArrowUpDown, UserCheck, ShieldAlert, Glasses, HardHat, Search, FilterX, Users as UsersIcon } from "lucide-react"

// Types
type Profile = {
    id: string
    full_name: string
    email?: string
    phone?: string
    nic_number?: string
    role: string
    department_id?: string
    designation_id?: string
    is_active: boolean
    created_at: string
}
type Project = { id: string, name: string }
type Department = { id: string, name: string }
type Designation = { id: string, title: string }

export function UserManagementTable({
    users,
    activeProjects,
    departments,
    designations
}: {
    users: any[],
    activeProjects: Project[],
    departments: Department[],
    designations: Designation[]
}) {
    const [sortField, setSortField] = useState<keyof Profile>("created_at")
    const [sortAsc, setSortAsc] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [roleFilter, setRoleFilter] = useState("all")
    const [deptFilter, setDeptFilter] = useState("all")
    const [page, setPage] = useState(1)
    const itemsPerPage = 10

    // Filter Logic
    const filteredUsers = useMemo(() => {
        let result = [...users]

        // Search
        if (searchQuery) {
            const lowerQuery = searchQuery.toLowerCase()
            result = result.filter(u =>
                u.full_name?.toLowerCase().includes(lowerQuery) ||
                u.email?.toLowerCase().includes(lowerQuery) ||
                u.phone?.toLowerCase().includes(lowerQuery) ||
                u.nic_number?.toLowerCase().includes(lowerQuery)
            )
        }

        // Dropdowns
        if (roleFilter !== "all") {
            result = result.filter(u => u.role === roleFilter)
        }
        if (deptFilter !== "all") {
            result = result.filter(u => u.department_id === deptFilter)
        }

        // Sort
        result.sort((a, b) => {
            const aVal = a[sortField] || ""
            const bVal = b[sortField] || ""
            if (aVal < bVal) return sortAsc ? -1 : 1
            if (aVal > bVal) return sortAsc ? 1 : -1
            return 0
        })

        return result
    }, [users, searchQuery, roleFilter, deptFilter, sortField, sortAsc])

    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage)
    const paginatedUsers = filteredUsers.slice((page - 1) * itemsPerPage, page * itemsPerPage)

    // Reset pagination when filters change
    useMemo(() => setPage(1), [searchQuery, roleFilter, deptFilter])

    function handleSort(field: keyof Profile) {
        if (sortField === field) {
            setSortAsc(!sortAsc)
        } else {
            setSortField(field)
            setSortAsc(true)
        }
    }

    const resetFilters = () => {
        setSearchQuery("")
        setRoleFilter("all")
        setDeptFilter("all")
        setPage(1)
    }

    // Role Badge Config
    const getRoleConfig = (role: string) => {
        switch (role?.toLowerCase()) {
            case 'super_admin':
                return { bg: 'bg-red-100 text-red-700', icon: ShieldAlert, label: 'Super Admin' }
            case 'editor':
                return { bg: 'bg-indigo-100 text-indigo-700', icon: ShieldAlert, label: 'Editor (Admin)' }
            case 'executive':
                return { bg: 'bg-purple-100 text-purple-700', icon: UsersIcon, label: 'Executive' }
            case 'auditor':
                return { bg: 'bg-amber-100 text-amber-700', icon: Glasses, label: 'Guest Auditor' }
            case 'laborer':
                return { bg: 'bg-emerald-100 text-emerald-700', icon: HardHat, label: 'Field Laborer' }
            default:
                return { bg: 'bg-slate-100 text-slate-700', icon: UserCheck, label: 'Unknown' }
        }
    }

    return (
        <div className="space-y-4">
            {/* Table Toolbar */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <div className="flex-1 flex flex-col sm:flex-row gap-3 w-full">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search users..."
                            className="pl-9"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                        <SelectTrigger className="w-full sm:w-[150px]">
                            <SelectValue placeholder="All Roles" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Roles</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                            <SelectItem value="executive">Executive</SelectItem>
                            <SelectItem value="auditor">Auditor</SelectItem>
                            <SelectItem value="laborer">Laborer</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={deptFilter} onValueChange={setDeptFilter}>
                        <SelectTrigger className="w-full sm:w-[160px]">
                            <SelectValue placeholder="All Departments" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Departments</SelectItem>
                            {departments.map((d) => (
                                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters" className="text-slate-500 hover:text-indigo-600">
                        <FilterX className="h-4 w-4" />
                    </Button>
                </div>

                <div className="shrink-0 w-full sm:w-auto mt-2 sm:mt-0">
                    <CreateUserDialog
                        projects={activeProjects}
                        departments={departments}
                        designations={designations}
                    />
                </div>
            </div>

            {/* The Data Grid */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="hidden md:block overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead
                                    className="cursor-pointer hover:text-indigo-600 transition-colors whitespace-nowrap"
                                    onClick={() => handleSort('full_name')}
                                >
                                    <div className="flex items-center gap-2">
                                        Name <ArrowUpDown className="h-3 w-3" />
                                    </div>
                                </TableHead>
                                <TableHead
                                    className="cursor-pointer hover:text-indigo-600 transition-colors whitespace-nowrap"
                                    onClick={() => handleSort('role')}
                                >
                                    <div className="flex items-center gap-2">
                                        Role / Access <ArrowUpDown className="h-3 w-3" />
                                    </div>
                                </TableHead>
                                <TableHead className="whitespace-nowrap">Department</TableHead>
                                <TableHead className="whitespace-nowrap">Status</TableHead>
                                <TableHead
                                    className="cursor-pointer hover:text-indigo-600 transition-colors whitespace-nowrap hidden lg:table-cell"
                                    onClick={() => handleSort('created_at')}
                                >
                                    <div className="flex items-center gap-2">
                                        Joined <ArrowUpDown className="h-3 w-3" />
                                    </div>
                                </TableHead>
                                <TableHead className="text-right whitespace-nowrap">Manage</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedUsers.map((user) => {
                                const RoleConf = getRoleConfig(user.role)
                                const Icon = RoleConf.icon
                                const deptName = departments.find(d => d.id === user.department_id)?.name || '-'

                                return (
                                    <TableRow key={user.id} className={`transition-colors ${user.is_active === false ? 'bg-slate-50/50 opacity-75' : 'hover:bg-slate-50/50'}`}>
                                        {/* Name Column */}
                                        <TableCell className="font-medium text-slate-900">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600 shrink-0">
                                                    {user.full_name?.charAt(0).toUpperCase() || '?'}
                                                </div>
                                                <div className="flex flex-col min-w-[120px]">
                                                    <span className="truncate">{user.full_name}</span>
                                                    <span className="text-xs text-slate-400 truncate">{user.email || user.phone || 'No contact info'}</span>
                                                </div>
                                            </div>
                                        </TableCell>

                                        {/* Role Column */}
                                        <TableCell>
                                            <Badge variant="outline" className={`font-semibold px-2.5 py-1 ${RoleConf.bg} border-transparent whitespace-nowrap`}>
                                                <Icon className="h-3.5 w-3.5 mr-1.5" />
                                                {RoleConf.label}
                                            </Badge>
                                        </TableCell>

                                        <TableCell className="text-slate-600 text-sm truncate max-w-[150px]">
                                            {deptName}
                                        </TableCell>

                                        <TableCell>
                                            {user.is_active !== false ? (
                                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge>
                                            ) : (
                                                <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200">Inactive</Badge>
                                            )}
                                        </TableCell>

                                        {/* Date Column */}
                                        <TableCell className="text-slate-500 text-sm hidden lg:table-cell whitespace-nowrap">
                                            {new Date(user.created_at).toLocaleDateString(undefined, {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric'
                                            })}
                                        </TableCell>

                                        {/* Actions Column */}
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <EditUserDialog
                                                    user={user}
                                                    activeProjects={activeProjects}
                                                    departments={departments}
                                                    designations={designations}
                                                />
                                                <DeleteUserDialog user={user} />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </div>

                {/* Mobile Card List View */}
                <div className="md:hidden flex flex-col p-4 bg-slate-50 gap-3">
                    {paginatedUsers.map(user => {
                        const RoleConf = getRoleConfig(user.role)
                        const Icon = RoleConf.icon
                        const deptName = departments.find(d => d.id === user.department_id)?.name || '-'

                        return (
                            <div key={user.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600 shrink-0">
                                            {user.full_name?.charAt(0).toUpperCase() || '?'}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-medium text-slate-900 truncate">{user.full_name}</p>
                                            <p className="text-xs text-slate-500 truncate">{user.email || user.phone || 'No contact info'}</p>
                                        </div>
                                    </div>
                                    {user.is_active !== false ? (
                                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0">Active</Badge>
                                    ) : (
                                        <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 shrink-0">Inactive</Badge>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div>
                                        <div className="text-slate-400 mb-0.5">Role</div>
                                        <Badge variant="outline" className={`font-semibold px-2 py-0.5 ${RoleConf.bg} border-transparent whitespace-nowrap`}>
                                            <Icon className="h-3 w-3 mr-1" />
                                            {RoleConf.label}
                                        </Badge>
                                    </div>
                                    <div>
                                        <div className="text-slate-400 mb-0.5">Department</div>
                                        <div className="font-medium text-slate-700 truncate">{deptName}</div>
                                    </div>
                                </div>
                                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                                    <EditUserDialog
                                        user={user}
                                        activeProjects={activeProjects}
                                        departments={departments}
                                        designations={designations}
                                    />
                                    <DeleteUserDialog user={user} />
                                </div>
                            </div>
                        )
                    })}
                </div>

                {filteredUsers.length === 0 && (
                    <div className="p-8 text-center text-slate-500">
                        No users found matching the filters.
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/50">
                        <div className="text-sm text-slate-500">
                            Showing <span className="font-medium">{(page - 1) * itemsPerPage + 1}</span> to <span className="font-medium">{Math.min(page * itemsPerPage, filteredUsers.length)}</span> of <span className="font-medium">{filteredUsers.length}</span> users
                        </div>
                        <div className="flex space-x-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
