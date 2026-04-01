'use client'

import { useState } from 'react'
import { cn } from "@/lib/utils"
import { CheckCircle, FileText, AlertCircle, Banknote, UserPlus, RefreshCw, LogIn, Activity, PlusCircle, Trash2, ChevronRight, Filter } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

export type ActivityActionType = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | string
export type ActivityEntityType = "project" | "profile" | "payment" | "attendance" | "leave_request" | "bill_request" | string

export interface ActivityItem {
    id: string
    action: ActivityActionType
    entity_type: ActivityEntityType
    entity_id?: string
    project_id?: string
    link_url?: string
    user_name: string
    project_name?: string
    log_date?: string
    created_at: string
}

interface ActivityTimelineProps {
    activities: ActivityItem[]
    userProjectIds?: string[] // Optional array of IDs the user is assigned to
    className?: string
}

// Map the action and entity type to specific visual styles
function getActivityVisuals(action: string, entityType: string) {
    const key = `${action}_${entityType}`.toUpperCase()

    // Specific combinations
    if (action === 'CREATE' && entityType === 'project') return { icon: PlusCircle, dotClass: "timeline-dot-green", title: "New Project Created" }
    if (action === 'UPDATE' && entityType === 'project') return { icon: RefreshCw, dotClass: "timeline-dot-blue", title: "Project Updated" }
    if (action === 'CREATE' && entityType === 'profile') return { icon: UserPlus, dotClass: "timeline-dot-green", title: "New User Added" }
    if (action === 'UPDATE' && entityType === 'attendance') return { icon: CheckCircle, dotClass: "timeline-dot-success", title: "Attendance Recorded" }
    if (action === 'CREATE' && entityType === 'payment') return { icon: Banknote, dotClass: "timeline-dot-destructive", title: "Payment Recorded" }
    if (action === 'CREATE' && entityType === 'leave_request') return { icon: FileText, dotClass: "timeline-dot-warning", title: "Leave Request Submitted" }
    if (action === 'CREATE' && entityType === 'daily_log') return { icon: FileText, dotClass: "timeline-dot-blue", title: "Daily Log Created" }
    if (action === 'UPDATE' && entityType === 'daily_log') return { icon: RefreshCw, dotClass: "timeline-dot-blue", title: "Daily Log Updated" }

    // Fallbacks by action
    if (action === 'CREATE') return { icon: PlusCircle, dotClass: "timeline-dot-green", title: `New ${entityType} Created` }
    if (action === 'UPDATE') return { icon: RefreshCw, dotClass: "timeline-dot-blue", title: `${entityType} Updated` }
    if (action === 'DELETE') return { icon: Trash2, dotClass: "timeline-dot-destructive", title: "Record Deleted" }
    if (action === 'LOGIN') return { icon: LogIn, dotClass: "timeline-dot-primary", title: "User Logged In" }

    // Ultimate fallback
    return { icon: Activity, dotClass: "timeline-dot-slate", title: `${action} on ${entityType}` }
}

export function ActivityTimeline({ activities, userProjectIds = [], className }: ActivityTimelineProps) {
    const [showOnlyMine, setShowOnlyMine] = useState(false)

    // Derived filtered list dynamically
    const displayedActivities = showOnlyMine
        ? activities.filter(a => {
            // Include if it matches a project ID, OR if it's a profile/system log without a project
            if (a.project_id) return userProjectIds.includes(a.project_id)
            if (a.entity_type === 'project' && a.entity_id) return userProjectIds.includes(a.entity_id)
            return true // Show non-project system events to everyone
        })
        : activities

    return (
        <div className={cn("glass-card-solid rounded-2xl p-6 flex flex-col h-full", className)}>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
                <Link href="/dashboard/activity" className="text-sm text-primary font-medium cursor-pointer hover:underline">
                    See All
                </Link>
            </div>

            {userProjectIds.length > 0 && (
                <div className="flex items-center gap-2 mb-6 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <Filter className="h-3.5 w-3.5 text-slate-400" />
                    <Label htmlFor="my-projects-mode" className="text-xs font-medium text-slate-600 cursor-pointer flex-1">
                        My Projects Only
                    </Label>
                    <Switch
                        id="my-projects-mode"
                        checked={showOnlyMine}
                        onCheckedChange={setShowOnlyMine}
                        className="scale-75 data-[state=checked]:bg-primary"
                    />
                </div>
            )}

            <div className="relative flex-1">
                {/* Timeline line */}
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gradient-to-b from-slate-200 to-transparent" />

                {/* Timeline items */}
                <div className="space-y-1">
                    {displayedActivities.length === 0 ? (
                        <div className="py-6 text-center flex flex-col items-center justify-center">
                            <Activity className="h-8 w-8 text-slate-200 mb-2" />
                            <p className="text-sm font-medium text-slate-600">No recent activity</p>
                            <p className="text-xs text-slate-400 mt-1">Check back later or adjust filters.</p>
                        </div>
                    ) : (
                        displayedActivities.map((activity) => {
                            const { icon: Icon, dotClass, title } = getActivityVisuals(activity.action, activity.entity_type)
                            let timeAgo = "Just now"
                            try {
                                timeAgo = formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
                            } catch (e) { }

                            // Determine wrapper component
                            const Wrapper = (activity.link_url ? Link : 'div') as React.ElementType
                            const wrapperProps = activity.link_url ? { href: activity.link_url } : {}

                            return (
                                <Wrapper
                                    key={activity.id}
                                    {...wrapperProps}
                                    className={cn(
                                        "flex gap-4 py-3 px-2 relative rounded-lg transition-colors group",
                                        activity.link_url ? "hover:bg-slate-50 cursor-pointer" : ""
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full z-10 border-2 border-white",
                                            dotClass
                                        )}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                    </div>

                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <h4 className={cn(
                                            "text-sm font-semibold truncate capitalize transition-colors",
                                            activity.link_url ? "text-slate-900 group-hover:text-primary" : "text-slate-900"
                                        )}>
                                            {title.replace(/_/g, ' ')}
                                        </h4>
                                        {activity.project_name && (
                                            <p className="text-xs text-primary font-medium truncate mt-0.5">
                                                On {activity.project_name}{activity.log_date ? ` • ${activity.log_date}` : ''}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-1 mt-0.5">
                                            <p className="text-xs text-slate-500 truncate">By {activity.user_name}</p>
                                            <span className="text-xs text-slate-400">•</span>
                                            <span className="text-xs text-slate-400" suppressHydrationWarning>{timeAgo}</span>
                                        </div>
                                    </div>

                                    {/* Action chevron for clickable items */}
                                    {activity.link_url && (
                                        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <ChevronRight className="h-4 w-4 text-slate-400" />
                                        </div>
                                    )}
                                </Wrapper>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}

