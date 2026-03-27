'use client'

import React, { useState, useEffect, useCallback, Fragment } from 'react'
import { getEmployeeDirectory, EmployeeQueryOptions } from '@/lib/actions/employee-queries'

export interface EmployeeProfile {
    id: string
    full_name: string
    email: string
    phone?: string | null
    nic_number?: string | null
    address?: string | null
    date_of_birth?: string | null
    date_joined?: string | null
    emergency_contact_name?: string | null
    emergency_contact_phone?: string | null
    employment_type?: string | null
    role: string
    is_active: boolean
    department?: {
        name: string
    } | null
    designation?: {
        title: string
    } | null
}
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Search, Loader2, ChevronLeft, ChevronRight, FilterX, ChevronDown, ChevronUp, MapPin, IdCard, Calendar } from "lucide-react"
import { format } from "date-fns"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

type Department = { id: string, name: string }

interface EmployeeDirectoryProps {
    departments: Department[]
    isExecutive?: boolean
}

export function EmployeeDirectory({ departments, isExecutive }: EmployeeDirectoryProps) {
    const getRoleBadgeStyle = (role: string) => {
        switch (role?.toLowerCase()) {
            case 'admin':
            case 'editor':
            case 'super_admin':
                return 'bg-[#1B3A6B]/10 text-[#1B3A6B] border-[#1B3A6B]/20'
            case 'executive':
                return 'bg-[#E85D2C]/10 text-[#E85D2C] border-[#E85D2C]/20'
            case 'auditor':
                return 'bg-purple-50 text-purple-700 border-purple-200'
            case 'laborer':
                return 'bg-[#2D8B5F]/10 text-[#2D8B5F] border-[#2D8B5F]/20'
            default:
                return 'bg-slate-50 text-slate-700 border-slate-200'
        }
    }

    const [profiles, setProfiles] = useState<EmployeeProfile[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Pagination
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalCount, setTotalCount] = useState(0)

    // Filters
    const [searchTerm, setSearchTerm] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [departmentId, setDepartmentId] = useState('all')
    const [role, setRole] = useState('all')
    const [status, setStatus] = useState<'active' | 'inactive' | 'all'>('active')
    const [expandedRowId, setExpandedRowId] = useState<string | null>(null)

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm)
            setPage(1) // Reset to page 1 on new search
        }, 500)
        return () => clearTimeout(timer)
    }, [searchTerm])

    const fetchProfiles = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const options: EmployeeQueryOptions = {
                searchTerm: debouncedSearch,
                departmentId,
                role,
                status,
                page,
                pageSize: 16
            }

            const result = await getEmployeeDirectory(options)

            if (result.success) {
                setProfiles(result.data as EmployeeProfile[])
                setTotalPages(result.totalPages)
                setTotalCount(result.count)
            } else {
                throw new Error(result.error)
            }
        } catch (err: any) {
            setError(err.message || 'Failed to load employee directory')
        } finally {
            setLoading(false)
        }
    }, [debouncedSearch, departmentId, role, status, page])

    useEffect(() => {
        fetchProfiles()
    }, [fetchProfiles])

    const resetFilters = () => {
        setSearchTerm('')
        setDepartmentId('all')
        setRole('all')
        setStatus('active')
        setPage(1)
    }

    return (
        <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            placeholder="Search by name, email, or NIC..."
                            className="pl-9"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row flex-wrap gap-2 md:flex-nowrap">
                        <Select value={departmentId} onValueChange={(val) => { setDepartmentId(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[160px]">
                                <SelectValue placeholder="Department" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Departments</SelectItem>
                                {departments.map(d => (
                                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={role} onValueChange={(val) => { setRole(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[140px]">
                                <SelectValue placeholder="Role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Roles</SelectItem>
                                <SelectItem value="editor">Admin</SelectItem>
                                <SelectItem value="executive">Executive</SelectItem>
                                <SelectItem value="auditor">Auditor</SelectItem>
                                <SelectItem value="laborer">Laborer</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={status} onValueChange={(val: any) => { setStatus(val); setPage(1) }}>
                            <SelectTrigger className="w-full sm:w-[130px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters" className="text-slate-500 hover:text-[#1B3A6B]">
                            <FilterX className="h-4 w-4" />
                        </Button>
                    </div>
                </div >
            </div >

            {/* Results */}
            {
                error && (
                    <div className="p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-100 text-sm">
                        {error}
                    </div>
                )
            }

            {
                loading ? (
                    <div className="flex justify-center items-center py-20 min-h-[300px]">
                        <Loader2 className="h-8 w-8 animate-spin text-[#1B3A6B]" />
                    </div>
                ) : profiles.length > 0 ? (
                    <>
                        <div className="flex items-center justify-between mb-4">
                            <div className="text-sm text-slate-500 font-medium">
                                Showing {profiles.length} of {totalCount} employees
                            </div>
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-[#0F1729]/[0.03] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                                    <TableRow>
                                        <TableHead className="w-12"></TableHead>
                                        <TableHead>Employee</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead>Department</TableHead>
                                        <TableHead>Contact</TableHead>
                                        <TableHead>Employment</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {profiles.map(profile => {
                                        const Initials = profile.full_name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || '?'
                                        const isExpanded = expandedRowId === profile.id

                                        return (
                                            <Fragment key={profile.id}>
                                                <TableRow className="hover:bg-[#1B3A6B]/[0.03] cursor-pointer transition-colors" onClick={() => setExpandedRowId(isExpanded ? null : profile.id)}>
                                                    <TableCell>
                                                        <Avatar className="h-8 w-8 border border-slate-200">
                                                            <AvatarFallback className="bg-[#1B3A6B]/10 text-[#1B3A6B] font-semibold text-xs">
                                                                {Initials}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium text-slate-900 whitespace-nowrap">{profile.full_name}</div>
                                                        <div className="text-xs text-slate-500 truncate max-w-[150px]">{profile.designation?.title || "No Designation"}</div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={`capitalize text-xs font-semibold ${getRoleBadgeStyle(profile.role)}`}>{profile.role.replace('_', ' ')}</Badge>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-slate-600">
                                                        {profile.department?.name || 'Unassigned'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="text-sm text-slate-700">{profile.email}</div>
                                                        {profile.phone && <div className="text-xs text-slate-500">{profile.phone}</div>}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="text-sm text-slate-700 capitalize">{profile.employment_type || 'Permanent'}</div>
                                                        {profile.date_joined && <div className="text-xs text-slate-500">Joined {format(new Date(profile.date_joined), 'MMM yyyy')}</div>}
                                                    </TableCell>
                                                    <TableCell>
                                                        {profile.is_active ? (
                                                            <Badge variant="outline" className="bg-[#2D8B5F]/10 text-[#2D8B5F] border-[#2D8B5F]/20 font-medium">Active</Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="bg-[#6B7280]/10 text-[#6B7280] font-medium border-[#6B7280]/20">Inactive</Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 pointer-events-none" asChild>
                                                            <div>
                                                                {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
                                                            </div>
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>

                                                {isExpanded && (
                                                    <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                                                        <TableCell colSpan={8} className="p-0 border-b">
                                                            <div className="p-6 px-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 border-t border-slate-100 shadow-inner">
                                                                {profile.address && (
                                                                    <div className="flex items-start gap-3 text-sm">
                                                                        <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                                                        <div>
                                                                            <span className="text-slate-900 block font-medium mb-1">Residential Address</span>
                                                                            <span className="text-slate-600">{profile.address}</span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {profile.nic_number && (
                                                                    <div className="flex items-start gap-3 text-sm">
                                                                        <IdCard className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                                                        <div>
                                                                            <span className="text-slate-900 block font-medium mb-1">National Identity Card (NIC)</span>
                                                                            <span className="text-slate-600">{profile.nic_number}</span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {profile.date_of_birth && (
                                                                    <div className="flex items-start gap-3 text-sm">
                                                                        <Calendar className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                                                        <div>
                                                                            <span className="text-slate-900 block font-medium mb-1">Date of Birth</span>
                                                                            <span className="text-slate-600">{format(new Date(profile.date_of_birth), 'MMMM d, yyyy')}</span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {!profile.address && !profile.nic_number && !profile.date_of_birth && (
                                                                    <div className="text-slate-500 italic text-sm py-2">No additional personal details available.</div>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                )}
                                            </Fragment>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Mobile Card List View */}
                        <div className="md:hidden space-y-3">
                            {profiles.map(profile => {
                                const Initials = profile.full_name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || '?'

                                return (
                                    <div key={profile.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10 border border-slate-200 shrink-0">
                                                <AvatarFallback className="bg-[#1B3A6B]/10 text-[#1B3A6B] font-semibold text-xs">
                                                    {Initials}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium text-slate-900 truncate">{profile.full_name}</p>
                                                <p className="text-xs text-slate-500 truncate">{profile.designation?.title || "No Designation"}</p>
                                            </div>
                                            {profile.is_active ? (
                                                <Badge variant="outline" className="bg-[#2D8B5F]/10 text-[#2D8B5F] border-[#2D8B5F]/20 font-medium whitespace-nowrap shrink-0">Active</Badge>
                                            ) : (
                                                <Badge variant="secondary" className="bg-[#6B7280]/10 text-[#6B7280] font-medium border-[#6B7280]/20 whitespace-nowrap shrink-0">Inactive</Badge>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                                            <div className="flex flex-col">
                                                <span className="text-slate-400 font-medium mb-0.5">Role</span>
                                                <span className={`capitalize px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getRoleBadgeStyle(profile.role)}`}>{profile.role.replace('_', ' ')}</span>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-slate-400 font-medium mb-0.5">Department</span>
                                                <span className="truncate">{profile.department?.name || 'Unassigned'}</span>
                                            </div>
                                        </div>
                                        <div className="pt-3 border-t border-slate-100 flex flex-col gap-1.5 text-xs text-slate-600">
                                            {profile.email && <div className="flex items-center gap-2 text-slate-500"><Search className="h-3.5 w-3.5" /> <span className="truncate">{profile.email}</span></div>}
                                            {profile.phone && <div className="flex items-center gap-2 text-slate-500"><Search className="h-3.5 w-3.5" /> <span className="truncate">{profile.phone}</span></div>}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex justify-center items-center gap-4 pt-4">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                >
                                    <ChevronLeft className="h-4 w-4 mr-1" /> Prev
                                </Button>
                                <span className="text-sm font-medium text-slate-600">
                                    Page {page} of {totalPages}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                >
                                    Next <ChevronRight className="h-4 w-4 ml-1" />
                                </Button>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-center py-20 bg-slate-50 border border-dashed border-slate-200 rounded-xl min-h-[300px] flex flex-col justify-center items-center">
                        <p className="text-slate-500 font-medium pb-2">No employees match your criteria.</p>
                        <Button variant="outline" size="sm" onClick={resetFilters}>Clear Filters</Button>
                    </div>
                )
            }
        </div >
    )
}
