import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ProgressBar } from "@/components/ui/progress"
import { ArrowRight, MapPin, Users, CalendarClock } from "lucide-react"
import { cn } from "@/lib/utils"
import { differenceInDays, parseISO } from "date-fns"

interface ProjectCardProps {
    id: string
    name: string
    contractNo: string
    status: string
    endDateTarget: string
    contractValue: number
    location: string | null
    progress?: number
    workersCount?: number
}



const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
        case "active":
        case "in_progress":
            return "bg-emerald-50 text-emerald-700 border-emerald-200"
        case "pending":
        case "suspended":
            return "bg-amber-50 text-amber-700 border-amber-200"
        case "completed":
            return "bg-indigo-50 text-indigo-700 border-indigo-200"
        default:
            return "bg-slate-50 text-slate-700 border-slate-200"
    }
}

export function ProjectCard({
    id,
    name,
    contractNo,
    status,
    endDateTarget,
    contractValue,
    location,
    progress = 0,
    workersCount = 0,
}: ProjectCardProps) {
    // Health Target Logic
    const daysRemaining = differenceInDays(parseISO(endDateTarget), new Date())
    let healthColor = "bg-slate-300" // fallback
    if (status.toLowerCase() === 'completed') {
        healthColor = "bg-indigo-500" // Done 
    } else if (daysRemaining > 60) {
        healthColor = "bg-emerald-500" // On track
    } else if (daysRemaining > 15) {
        healthColor = "bg-amber-500" // Approaching
    } else {
        healthColor = "bg-rose-500" // Urgent/Overdue
    }

    return (
        <div className="glass-card-solid rounded-2xl p-6 hover-elevate group">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Badge
                        variant="outline"
                        className={cn("font-semibold text-xs uppercase tracking-wide", getStatusBadgeClass(status))}
                    >
                        {status.replace("_", " ")}
                    </Badge>
                    <div title="Health Target" className={cn("h-2.5 w-2.5 rounded-full animate-pulse-soft", healthColor)} />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>
                        {new Date(endDateTarget).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                </div>
            </div>

            {/* Title & Code */}
            <h4 className="text-base font-bold text-slate-900 leading-tight mb-1 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                {name}
            </h4>
            <span className="text-xs text-slate-400 font-mono">{contractNo}</span>

            {/* Progress Bar */}
            <div className="mt-4 mb-4">
                <ProgressBar value={progress} />
            </div>

            {/* Meta Grid */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm">{location || "N/A"}</span>
                </div>
                {workersCount > 0 && (
                    <div className="flex items-center gap-1.5 text-slate-500">
                        <Users className="h-4 w-4" />
                        <span className="text-sm">{workersCount}</span>
                    </div>
                )}
            </div>

            {/* CTA Button */}
            <Link href={`/dashboard/projects/${id}`} className="block mt-4">
                <Button
                    variant="outline"
                    className="w-full justify-between bg-slate-50 border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all"
                >
                    View Dashboard
                    <ArrowRight className="h-4 w-4 opacity-50 group-hover:translate-x-1 group-hover:opacity-100 transition-all" />
                </Button>
            </Link>
        </div>
    )
}
