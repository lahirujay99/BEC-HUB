import { cn } from "@/lib/utils"
import { CheckCircle, FileText, AlertCircle, Banknote, UserPlus, RefreshCw, LogIn, Activity, PlusCircle, Trash2 } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

export type ActivityActionType = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | string
export type ActivityEntityType = "project" | "profile" | "payment" | "attendance" | "leave_request" | "bill_request" | string

export interface ActivityItem {
    id: string
    action: ActivityActionType
    entity_type: ActivityEntityType
    user_name: string
    project_name?: string
    log_date?: string
    created_at: string
}

interface ActivityTimelineProps {
    activities: ActivityItem[]
    className?: string
}

// Map the action and entity type to specific visual styles
function getActivityVisuals(action: string, entityType: string) {
    const key = `${action}_${entityType}`.toUpperCase()

    // Specific combinations
    if (action === 'CREATE' && entityType === 'project') return { icon: PlusCircle, dotClass: "timeline-dot-green", title: "New Project Created" }
    if (action === 'UPDATE' && entityType === 'project') return { icon: RefreshCw, dotClass: "timeline-dot-blue", title: "Project Updated" }
    if (action === 'CREATE' && entityType === 'profile') return { icon: UserPlus, dotClass: "timeline-dot-green", title: "New User Added" }
    if (action === 'UPDATE' && entityType === 'attendance') return { icon: CheckCircle, dotClass: "timeline-dot-emerald", title: "Attendance Recorded" }
    if (action === 'CREATE' && entityType === 'payment') return { icon: Banknote, dotClass: "timeline-dot-rose", title: "Payment Recorded" }
    if (action === 'CREATE' && entityType === 'leave_request') return { icon: FileText, dotClass: "timeline-dot-amber", title: "Leave Request Submitted" }
    if (action === 'CREATE' && entityType === 'daily_log') return { icon: FileText, dotClass: "timeline-dot-blue", title: "Daily Log Created" }
    if (action === 'UPDATE' && entityType === 'daily_log') return { icon: RefreshCw, dotClass: "timeline-dot-blue", title: "Daily Log Updated" }

    // Fallbacks by action
    if (action === 'CREATE') return { icon: PlusCircle, dotClass: "timeline-dot-green", title: `New ${entityType} Created` }
    if (action === 'UPDATE') return { icon: RefreshCw, dotClass: "timeline-dot-blue", title: `${entityType} Updated` }
    if (action === 'DELETE') return { icon: Trash2, dotClass: "timeline-dot-rose", title: "Record Deleted" }
    if (action === 'LOGIN') return { icon: LogIn, dotClass: "timeline-dot-indigo", title: "User Logged In" }

    // Ultimate fallback
    return { icon: Activity, dotClass: "timeline-dot-slate", title: `${action} on ${entityType}` }
}

export function ActivityTimeline({ activities, className }: ActivityTimelineProps) {
    return (
        <div className={cn("glass-card-solid rounded-2xl p-6", className)}>
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
                <span className="text-sm text-indigo-600 font-medium cursor-pointer hover:underline">
                    See All
                </span>
            </div>

            <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gradient-to-b from-slate-200 to-transparent" />

                {/* Timeline items */}
                <div className="space-y-1">
                    {activities.length === 0 ? (
                        <div className="py-6 text-center text-sm text-slate-500">
                            No recent activity found.
                        </div>
                    ) : (
                        activities.map((activity) => {
                            const { icon: Icon, dotClass, title } = getActivityVisuals(activity.action, activity.entity_type)
                            let timeAgo = "Just now"
                            try {
                                timeAgo = formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
                            } catch (e) { }

                            return (
                                <div key={activity.id} className="flex gap-4 py-3 relative">
                                    <div
                                        className={cn(
                                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full z-10 border-2 border-white",
                                            dotClass
                                        )}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                    </div>

                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <h4 className="text-sm font-semibold text-slate-900 truncate capitalize">{title.replace(/_/g, ' ')}</h4>
                                        {activity.project_name && (
                                            <p className="text-xs text-indigo-600 font-medium truncate mt-0.5">
                                                On {activity.project_name}{activity.log_date ? ` • ${activity.log_date}` : ''}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-1 mt-0.5">
                                            <p className="text-xs text-slate-500 truncate">By {activity.user_name}</p>
                                            <span className="text-xs text-slate-400">•</span>
                                            <span className="text-xs text-slate-400">{timeAgo}</span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}

