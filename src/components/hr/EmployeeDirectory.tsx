'use client'

import { useState, useEffect, useCallback } from 'react'
import { getEmployeeDirectory, EmployeeQueryOptions } from '@/lib/actions/employee-queries'
import { EmployeeCard, EmployeeProfile } from './EmployeeCard'
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Search, Loader2, ChevronLeft, ChevronRight, FilterX } from "lucide-react"

type Department = { id: string, name: string }

interface EmployeeDirectoryProps {
    departments: Department[]
    isExecutive?: boolean
}

export function EmployeeDirectory({ departments, isExecutive }: EmployeeDirectoryProps) {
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
                pageSize: 12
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

                    <div className="flex flex-wrap gap-2 md:flex-nowrap">
                        <Select value={departmentId} onValueChange={(val) => { setDepartmentId(val); setPage(1) }}>
                            <SelectTrigger className="w-[160px]">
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
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Roles</SelectItem>
                                <SelectItem value="editor">Admin</SelectItem>
                                <SelectItem value="executive">Executive</SelectItem>
                                <SelectItem value="auditor">Auditor</SelectItem>
                                <SelectItem value="laborer">Laborer</SelectItem>
                                <SelectItem value="viewer">Viewer</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={status} onValueChange={(val: any) => { setStatus(val); setPage(1) }}>
                            <SelectTrigger className="w-[130px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button variant="ghost" size="icon" onClick={resetFilters} title="Reset Filters" className="text-slate-500 hover:text-indigo-600">
                            <FilterX className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Results */}
            {error && (
                <div className="p-4 bg-rose-50 text-rose-600 rounded-xl border border-rose-100 text-sm">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex justify-center items-center py-20 min-h-[300px]">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                </div>
            ) : profiles.length > 0 ? (
                <>
                    <div className="text-sm text-slate-500 font-medium">
                        Showing {profiles.length} of {totalCount} employees
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                        {profiles.map(profile => (
                            <EmployeeCard key={profile.id} profile={profile} expandable={true} isExecutive={isExecutive} />
                        ))}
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
            )}
        </div>
    )
}
