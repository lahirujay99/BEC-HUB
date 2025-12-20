import { cn } from "@/lib/utils"
import { CheckCircle, FileText, AlertCircle, Banknote, UserPlus, Camera } from "lucide-react"

type ActivityType = "completed" | "document" | "warning" | "payment" | "user" | "evidence"

interface ActivityItem {
    id: string
    type: ActivityType
    title: string
    description: string
    timestamp: string
}

interface ActivityTimelineProps {
    activities: ActivityItem[]
    className?: string
}

const activityConfig: Record<ActivityType, { icon: typeof CheckCircle; dotClass: string }> = {
    completed: { icon: CheckCircle, dotClass: "timeline-dot-green" },
    document: { icon: FileText, dotClass: "timeline-dot-blue" },
    warning: { icon: AlertCircle, dotClass: "timeline-dot-amber" },
    payment: { icon: Banknote, dotClass: "timeline-dot-rose" },
    user: { icon: UserPlus, dotClass: "timeline-dot-green" },
    evidence: { icon: Camera, dotClass: "timeline-dot-blue" },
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
                    {activities.map((activity) => {
                        const config = activityConfig[activity.type]
                        const Icon = config.icon

                        return (
                            <div key={activity.id} className="flex gap-4 py-3 relative">
                                <div
                                    className={cn(
                                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full z-10",
                                        config.dotClass
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-semibold text-slate-900 truncate">{activity.title}</h4>
                                    <p className="text-xs text-slate-500 truncate">{activity.description}</p>
                                    <span className="text-xs text-slate-400">{activity.timestamp}</span>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

// Mock data generator for demo purposes
export function getMockActivities(): ActivityItem[] {
    return [
        {
            id: "1",
            type: "completed",
            title: "Milestone Completed",
            description: "Phase 2 foundation work done",
            timestamp: "2 hours ago",
        },
        {
            id: "2",
            type: "document",
            title: "Document Uploaded",
            description: "Invoice #WB-2024-456 added",
            timestamp: "4 hours ago",
        },
        {
            id: "3",
            type: "warning",
            title: "Material Request",
            description: "PVC Pipes - 200 units pending",
            timestamp: "Yesterday",
        },
        {
            id: "4",
            type: "payment",
            title: "Payment Processed",
            description: "Advance payment completed",
            timestamp: "Yesterday",
        },
        {
            id: "5",
            type: "user",
            title: "New Worker Added",
            description: "Team member joined project",
            timestamp: "2 days ago",
        },
        {
            id: "6",
            type: "evidence",
            title: "Evidence Uploaded",
            description: "12 site photos added",
            timestamp: "3 days ago",
        },
    ]
}
