import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
    ClipboardList,
    Upload,
    Receipt,
    Package,
    Clock
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"

interface Activity {
    id: string
    type: 'log' | 'evidence' | 'bill' | 'inventory'
    title: string
    description?: string
    date: string
    status?: string
}

interface RecentActivityCardProps {
    activities: Activity[]
}

const typeConfig = {
    log: {
        icon: ClipboardList,
        color: "bg-indigo-100 text-indigo-600",
        label: "Daily Log"
    },
    evidence: {
        icon: Upload,
        color: "bg-emerald-100 text-emerald-600",
        label: "Evidence"
    },
    bill: {
        icon: Receipt,
        color: "bg-cyan-100 text-cyan-600",
        label: "Bill"
    },
    inventory: {
        icon: Package,
        color: "bg-amber-100 text-amber-600",
        label: "Inventory"
    }
}

export function RecentActivityCard({ activities }: RecentActivityCardProps) {
    if (!activities || activities.length === 0) {
        return (
            <Card className="overflow-hidden">
                <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-slate-100/50">
                    <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400" />
                        Recent Activity
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="rounded-full bg-slate-100 p-3 mb-3">
                            <Clock className="h-6 w-6 text-slate-400" />
                        </div>
                        <p className="text-sm text-slate-500">No recent activity</p>
                        <p className="text-xs text-slate-400 mt-1">Activity will appear here as you work</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="overflow-hidden">
            <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-indigo-50/30">
                <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-indigo-500" />
                    Recent Activity
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
                <div className="space-y-4">
                    {activities.slice(0, 5).map((activity, index) => {
                        const config = typeConfig[activity.type]
                        const Icon = config.icon

                        return (
                            <div key={activity.id} className="flex gap-3">
                                {/* Timeline line */}
                                <div className="flex flex-col items-center">
                                    <div className={`rounded-full p-2 ${config.color} ring-2 ring-white shadow-sm`}>
                                        <Icon className="h-3.5 w-3.5" />
                                    </div>
                                    {index < activities.length - 1 && (
                                        <div className="w-px flex-1 bg-slate-200 mt-2 border-l border-dashed border-slate-300" />
                                    )}
                                </div>

                                {/* Content */}
                                <div className="flex-1 pb-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                                            {activity.description && (
                                                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{activity.description}</p>
                                            )}
                                        </div>
                                        {activity.status && (
                                            <Badge variant="outline" className="text-xs shrink-0">
                                                {activity.status}
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">
                                        {formatDistanceToNow(new Date(activity.date), { addSuffix: true })}
                                    </p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </CardContent>
        </Card>
    )
}
