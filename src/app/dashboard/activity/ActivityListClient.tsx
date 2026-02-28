'use client'

import { useState, useMemo } from 'react'
import { ActivityItem } from "@/components/dashboard/ActivityTimeline"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { format, isWithinInterval, startOfDay, endOfDay } from "date-fns"
import { Search, FilterX, ChevronRight, Activity, FileText, Banknote, UserPlus, LogOut, RefreshCw, Trash2, PlusCircle, Download } from "lucide-react"
import Link from 'next/link'
import { cn } from "@/lib/utils"
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface ActivityListClientProps {
    initialActivities: ActivityItem[]
    projects: { id: string, name: string }[]
    users: { id: string, name: string }[]
}

export function ActivityListClient({ initialActivities, projects, users }: ActivityListClientProps) {
    const [searchTerm, setSearchTerm] = useState('')
    const [projectId, setProjectId] = useState('all')
    const [userId, setUserId] = useState('all')
    const [entityType, setEntityType] = useState('all')

    // Minimal date filter state (today, 7days, 30days)
    const [dateRange, setDateRange] = useState('all') // 'all', 'today', '7d', '30d'

    const filteredActivities = useMemo(() => {
        return initialActivities.filter(activity => {
            // 1. Search filter
            const matchesSearch =
                activity.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                activity.entity_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
                activity.project_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                activity.user_name.toLowerCase().includes(searchTerm.toLowerCase())

            if (!matchesSearch) return false

            // 2. Project filter
            if (projectId !== 'all') {
                // ActivityItem project tracking - we only have project_name or entity_id directly mapped.
                // Wait, for Project filter we need to match the actual project ID or name.
                // Since we have project_name in activity, let's look up the project name by ID to match it, or check entity_id/link_url.
                const targetProject = projects.find(p => p.id === projectId)
                if (targetProject && activity.project_name !== targetProject.name && (activity.entity_type === 'project' && activity.entity_id !== projectId)) return false
            }

            // 3. User filter
            if (userId !== 'all') {
                // Matching by user_name since that's what's passed for now
                const targetUser = users.find(u => u.id === userId)
                if (targetUser && activity.user_name !== targetUser.name) return false
            }

            // 4. Entity Type filter
            if (entityType !== 'all') {
                if (activity.entity_type !== entityType) return false
            }

            // 5. Date filter
            if (dateRange !== 'all') {
                const d = new Date(activity.created_at)
                const now = new Date()
                if (dateRange === 'today' && !isWithinInterval(d, { start: startOfDay(now), end: endOfDay(now) })) return false
                if (dateRange === '7d' && d.getTime() < now.getTime() - 7 * 24 * 60 * 60 * 1000) return false
                if (dateRange === '30d' && d.getTime() < now.getTime() - 30 * 24 * 60 * 60 * 1000) return false
            }

            return true
        })
    }, [initialActivities, searchTerm, projectId, userId, entityType, dateRange, projects, users])

    const clearFilters = () => {
        setSearchTerm('')
        setProjectId('all')
        setUserId('all')
        setEntityType('all')
        setDateRange('all')
    }

    // Get visual for activity
    const getActivityIcon = (action: string, entity: string) => {
        if (entity === 'daily_log') return <FileText className="h-4 w-4" />
        if (entity === 'payment') return <Banknote className="h-4 w-4" />
        if (entity === 'attendance') return <UserPlus className="h-4 w-4" />
        if (entity === 'leave_request') return <LogOut className="h-4 w-4" />
        if (action === 'CREATE') return <PlusCircle className="h-4 w-4 text-emerald-600" />
        if (action === 'DELETE') return <Trash2 className="h-4 w-4 text-rose-600" />
        if (action === 'UPDATE') return <RefreshCw className="h-4 w-4 text-blue-600" />
        return <Activity className="h-4 w-4" />
    }

    const handleExportPDF = () => {
        const doc = new jsPDF()

        // Header
        doc.setFontSize(20)
        doc.text('Global Activity Log', 14, 22)
        doc.setFontSize(11)
        doc.setTextColor(100)
        doc.text(`Generated on: ${format(new Date(), 'PPpp')}`, 14, 30)

        // Filter Context
        const activeFilters = [
            projectId !== 'all' ? `Project: ${projects.find(p => p.id === projectId)?.name || projectId}` : '',
            userId !== 'all' ? `User: ${users.find(u => u.id === userId)?.name || userId}` : '',
            entityType !== 'all' ? `Type: ${entityType}` : '',
            dateRange !== 'all' ? `Date: ${dateRange}` : ''
        ].filter(Boolean)

        if (activeFilters.length > 0) {
            doc.setFontSize(10)
            doc.text(`Filters: ${activeFilters.join(' | ')}`, 14, 38)
        }

        // Table Data
        const tableColumn = ["Date", "User", "Action", "Entity", "Project"]
        const tableRows: string[][] = []

        filteredActivities.forEach(activity => {
            const rowData = [
                format(new Date(activity.created_at), 'MMM d, yyyy HH:mm'),
                activity.user_name,
                activity.action,
                activity.entity_type.replace('_', ' '),
                activity.project_name || 'System'
            ]
            tableRows.push(rowData)
        })

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: activeFilters.length > 0 ? 44 : 38,
            theme: 'striped',
            headStyles: { fillColor: [79, 70, 229] }, // Indigo 600
            styles: { fontSize: 9 },
            alternateRowStyles: { fillColor: [248, 250, 252] } // Slate 50
        })

        doc.save(`activity-log-${format(new Date(), 'yyyy-MM-dd')}.pdf`)
    }

    return (
        <div className="space-y-6">
            {/* FILTER BAR */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-end">
                <div className="flex-1 min-w-[200px] space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">Search Logs</label>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search actions, projects or users..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 bg-slate-50"
                        />
                    </div>
                </div>

                <div className="w-1/6 min-w-[150px] space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">Project</label>
                    <Select value={projectId} onValueChange={setProjectId}>
                        <SelectTrigger className="bg-slate-50">
                            <SelectValue placeholder="All Projects" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Projects</SelectItem>
                            {projects.map(p => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="w-1/6 min-w-[150px] space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">User</label>
                    <Select value={userId} onValueChange={setUserId}>
                        <SelectTrigger className="bg-slate-50">
                            <SelectValue placeholder="All Users" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Users</SelectItem>
                            {users.map(u => (
                                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="w-1/6 min-w-[150px] space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">Entity</label>
                    <Select value={entityType} onValueChange={setEntityType}>
                        <SelectTrigger className="bg-slate-50">
                            <SelectValue placeholder="All Activities" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Activities</SelectItem>
                            <SelectItem value="daily_log">Daily Logs</SelectItem>
                            <SelectItem value="project">Projects</SelectItem>
                            <SelectItem value="payment">Payments</SelectItem>
                            <SelectItem value="attendance">Attendance</SelectItem>
                            <SelectItem value="leave_request">Leaves</SelectItem>
                            <SelectItem value="bill_request">Bills</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="w-1/6 min-w-[150px] space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">Date</label>
                    <Select value={dateRange} onValueChange={setDateRange}>
                        <SelectTrigger className="bg-slate-50">
                            <SelectValue placeholder="Any Time" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Any Time</SelectItem>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="7d">Last 7 Days</SelectItem>
                            <SelectItem value="30d">Last 30 Days</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex gap-2 mb-[1px]">
                    <Button variant="outline" size="icon" onClick={clearFilters} className="shrink-0" title="Clear Filters">
                        <FilterX className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="outline" onClick={handleExportPDF} className="shrink-0 text-slate-600 hover:text-slate-900 border-slate-200" title="Export to PDF">
                        <Download className="mr-2 h-4 w-4" />
                        Export PDF
                    </Button>
                </div>
            </div>

            {/* ACTIVITY LIST */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <ul className="divide-y divide-slate-100">
                    {filteredActivities.length === 0 ? (
                        <div className="text-center py-12">
                            <Activity className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                            <h3 className="text-lg font-bold text-slate-900">No activity found</h3>
                            <p className="text-slate-500 text-sm max-w-sm mx-auto mt-1">
                                Try adjusting your filters or search term to see more results.
                            </p>
                            <Button onClick={clearFilters} variant="outline" className="mt-4">
                                Clear all filters
                            </Button>
                        </div>
                    ) : (
                        filteredActivities.map((activity) => {
                            const Wrapper = (activity.link_url ? Link : 'div') as React.ElementType
                            const wrapperProps = activity.link_url ? { href: activity.link_url } : {}
                            return (
                                <li key={activity.id} className="group">
                                    <Wrapper
                                        {...wrapperProps}
                                        className={cn(
                                            "flex items-center gap-4 p-4 transition-colors",
                                            activity.link_url ? "hover:bg-slate-50 cursor-pointer" : ""
                                        )}
                                    >
                                        <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 border border-slate-200 group-hover:border-indigo-200 group-hover:bg-indigo-50 transition-colors">
                                            {getActivityIcon(activity.action, activity.entity_type)}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                                                {activity.action === "CREATE" ? "New" : activity.action === "DELETE" ? "Deleted" : "Updated"} <span className="capitalize">{activity.entity_type.replace('_', ' ')}</span>
                                            </p>
                                            <div className="flex items-center text-xs text-slate-500 mt-1 space-x-2">
                                                <span className="font-medium text-slate-700">{activity.user_name}</span>
                                                <span>•</span>
                                                <span className="truncate">{activity.project_name ? `Project: ${activity.project_name}` : 'System Log'}</span>
                                                {activity.log_date && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{activity.log_date}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex-shrink-0 text-right">
                                            <p className="text-xs text-slate-400 whitespace-nowrap mb-1">
                                                {format(new Date(activity.created_at), 'MMM d, h:mm a')}
                                            </p>
                                            {activity.link_url && (
                                                <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <ChevronRight className="h-4 w-4 text-indigo-500" />
                                                </div>
                                            )}
                                        </div>
                                    </Wrapper>
                                </li>
                            )
                        })
                    )}
                </ul>
            </div>
            <div className="text-center text-xs text-slate-400 pb-8">
                Showing top {filteredActivities.length} results.
            </div>
        </div>
    )
}
