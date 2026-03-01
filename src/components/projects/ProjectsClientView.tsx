'use client'

import { useState, useMemo } from "react"
import { Search, Filter, ArrowDownUp, CheckCircle2, Clock, PlayCircle, AlertCircle, LayoutGrid, List } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ProjectCard } from "@/components/dashboard/ProjectCard"
import { NewProjectDialog } from "@/components/projects/NewProjectDialog"
import { cn } from "@/lib/utils"

// Types matching the Supabase row type
interface Project {
    id: string
    name: string
    contract_no: string
    status: string
    end_date_target: string
    contract_value: number
    location: string | null
    created_at?: string
    // add other fields if needed for sorting/filtering
}

interface ProjectsClientViewProps {
    projects: Project[] | null
}

type SortOption = 'newest' | 'oldest' | 'nameAsc' | 'nameDesc' | 'valueHigh' | 'valueLow' | 'deadlineSoon'

export function ProjectsClientView({ projects }: ProjectsClientViewProps) {
    const defaultData = projects || []

    // State
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [sortBy, setSortBy] = useState<SortOption>('newest')
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

    // Derived Statistics
    const stats = useMemo(() => {
        const total = defaultData.length
        let active = 0
        let pending = 0
        let completed = 0

        defaultData.forEach(p => {
            const status = p.status?.toLowerCase() || ""
            if (status === 'active' || status === 'in_progress') active++
            else if (status === 'pending' || status === 'suspended') pending++
            else if (status === 'completed') completed++
        })

        return { total, active, pending, completed }
    }, [defaultData])

    // Filtering & Sorting Logic
    const filteredAndSortedProjects = useMemo(() => {
        let result = [...defaultData]

        // 1. Search Filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase()
            result = result.filter(p =>
                p.name?.toLowerCase().includes(query) ||
                p.contract_no?.toLowerCase().includes(query)
            )
        }

        // 2. Status Filter
        if (statusFilter !== 'all') {
            result = result.filter(p => {
                const s = p.status?.toLowerCase() || ""
                if (statusFilter === 'active') return s === 'active' || s === 'in_progress'
                if (statusFilter === 'pending') return s === 'pending' || s === 'suspended'
                if (statusFilter === 'completed') return s === 'completed'
                return true
            })
        }

        // 3. Sorting
        result.sort((a, b) => {
            switch (sortBy) {
                case 'newest':
                    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
                case 'oldest':
                    return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
                case 'nameAsc':
                    return (a.name || "").localeCompare(b.name || "")
                case 'nameDesc':
                    return (b.name || "").localeCompare(a.name || "")
                case 'valueHigh':
                    return (b.contract_value || 0) - (a.contract_value || 0)
                case 'valueLow':
                    return (a.contract_value || 0) - (b.contract_value || 0)
                case 'deadlineSoon':
                    return new Date(a.end_date_target || 0).getTime() - new Date(b.end_date_target || 0).getTime()
                default:
                    return 0
            }
        })

        return result
    }, [defaultData, searchQuery, statusFilter, sortBy])

    return (
        <div className="space-y-8">
            {/* 1. Header & Summary Stats */}
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
                        Projects
                        <span className="text-sm px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium border border-slate-200">
                            {stats.total} Total
                        </span>
                    </h1>

                    {/* Live KPI Pills */}
                    <div className="flex flex-wrap items-center gap-3 mt-4">
                        <button
                            onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
                            className={cn(
                                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border",
                                statusFilter === 'active'
                                    ? "bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            )}>
                            <PlayCircle className="h-4 w-4 text-emerald-500" />
                            {stats.active} Active
                        </button>

                        <button
                            onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
                            className={cn(
                                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border",
                                statusFilter === 'pending'
                                    ? "bg-amber-50 border-amber-200 text-amber-700 shadow-sm"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            )}>
                            <Clock className="h-4 w-4 text-amber-500" />
                            {stats.pending} Pending
                        </button>

                        <button
                            onClick={() => setStatusFilter(statusFilter === 'completed' ? 'all' : 'completed')}
                            className={cn(
                                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border",
                                statusFilter === 'completed'
                                    ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            )}>
                            <CheckCircle2 className="h-4 w-4 text-indigo-500" />
                            {stats.completed} Completed
                        </button>
                    </div>
                </div>
                <div className="shrink-0">
                    <NewProjectDialog />
                </div>
            </div>

            {/* 2. Interactive Search & Filters Bar */}
            <div className="flex flex-col lg:flex-row gap-4 items-center bg-white p-2 rounded-xl border border-slate-200 shadow-sm sticky top-4 z-10 backdrop-blur-xl bg-white/80 transition-all">

                {/* Search Input */}
                <div className="relative w-full lg:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search by name or contract ID..."
                        className="pl-9 bg-slate-50/50 border-transparent hover:border-slate-200 focus-visible:ring-indigo-500 focus-visible:bg-white transition-all shadow-none h-10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-medium"
                        >
                            Clear
                        </button>
                    )}
                </div>

                {/* Quick Status Tabs (Desktop) */}
                <div className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-lg">
                    {['all', 'active', 'pending', 'completed'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={cn(
                                "px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-all",
                                statusFilter === status
                                    ? "bg-white text-slate-900 shadow-sm"
                                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                            )}
                        >
                            {status}
                        </button>
                    ))}
                </div>

                <div className="w-px h-6 bg-slate-200 hidden lg:block mx-2"></div>

                {/* Sort & View Mode Controls */}
                <div className="flex items-center justify-between w-full lg:w-auto ml-auto gap-3">
                    <div className="relative group">
                        <select
                            className="appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-9 pr-8 py-2.5 cursor-pointer hover:bg-slate-100 transition-colors"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as SortOption)}
                        >
                            <option value="newest">Sort: Newest</option>
                            <option value="oldest">Sort: Oldest</option>
                            <option value="nameAsc">Name: A-Z</option>
                            <option value="nameDesc">Name: Z-A</option>
                            <option value="valueHigh">Value: High-Low</option>
                            <option value="deadlineSoon">Deadline: Soonest</option>
                        </select>
                        <ArrowDownUp className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>

                    {/* View Toggle (Grid / List) */}
                    <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={cn(
                                "p-1.5 rounded-md transition-all",
                                viewMode === 'grid' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-700"
                            )}
                            title="Grid View"
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={cn(
                                "p-1.5 rounded-md transition-all",
                                viewMode === 'list' ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-700"
                            )}
                            title="List View"
                        >
                            <List className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* 3. Grid Rendering */}
            {filteredAndSortedProjects.length > 0 ? (
                <div className={cn(
                    "grid gap-4 md:gap-6",
                    viewMode === 'grid' ? "md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"
                )}>
                    {filteredAndSortedProjects.map((project, index) => (
                        <ProjectCard
                            key={project.id}
                            id={project.id}
                            name={project.name}
                            contractNo={project.contract_no}
                            status={project.status}
                            endDateTarget={project.end_date_target}
                            contractValue={project.contract_value}
                            location={project.location}
                            progress={0} // TODO: connect to real progress
                            workersCount={0} // TODO: connect to real workers count
                            index={index}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50 py-24 text-center animate-fade-in-up">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm border border-slate-100 mb-4">
                        <AlertCircle className="h-6 w-6 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">No projects found</h3>
                    <p className="text-sm text-slate-500 max-w-sm mt-2 mb-6">
                        {searchQuery
                            ? `We couldn't find anything matching "${searchQuery}". Try adjusting your filters.`
                            : "Get started by creating a new project contract in the system."}
                    </p>
                    {searchQuery || statusFilter !== 'all' ? (
                        <Button
                            variant="outline"
                            onClick={() => {
                                setSearchQuery("");
                                setStatusFilter("all");
                            }}
                        >
                            Clear Filters
                        </Button>
                    ) : (
                        <NewProjectDialog />
                    )}
                </div>
            )}
        </div>
    )
}
