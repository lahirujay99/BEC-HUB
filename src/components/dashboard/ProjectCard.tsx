import Link from "next/link"
import { ArrowRight, MapPin, Users, CalendarClock, Wallet } from "lucide-react"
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
    index?: number // Used for stagger animation
}

const getStatusConfig = (status: string) => {
    switch (status.toLowerCase()) {
        case "active":
        case "in_progress":
            return {
                dotClass: "bg-emerald-500",
                textClass: "text-emerald-700 font-medium",
                cardClass: "card-hover-glow-active before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-emerald-400 before:to-emerald-600",
            }
        case "pending":
        case "suspended":
            return {
                dotClass: "bg-amber-500",
                textClass: "text-amber-700 font-medium",
                cardClass: "card-hover-glow-pending before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-amber-400 before:to-amber-600",
            }
        case "completed":
            return {
                dotClass: "bg-indigo-500",
                textClass: "text-indigo-700 font-medium",
                cardClass: "card-hover-glow-completed before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-indigo-400 before:to-indigo-600",
            }
        default:
            return {
                dotClass: "bg-slate-400",
                textClass: "text-slate-700 font-medium",
                cardClass: "card-hover-glow-default before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-slate-300 before:to-slate-400",
            }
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
    index = 0,
}: ProjectCardProps) {
    // Determine Project Health and Status Styles
    const daysRemaining = differenceInDays(parseISO(endDateTarget), new Date())
    const statusConfig = getStatusConfig(status)
    const isCompleted = status.toLowerCase() === 'completed'

    let healthClass = "progress-completed"
    let healthText = "Completed"
    let healthTextColor = "text-indigo-600 font-medium"

    if (!isCompleted) {
        if (daysRemaining < 0) {
            healthClass = "progress-critical"
            healthText = `${Math.abs(daysRemaining)} days overdue`
            healthTextColor = "text-rose-600 font-semibold"
        } else if (daysRemaining <= 15) {
            healthClass = "progress-critical"
            healthText = `${daysRemaining} days left`
            healthTextColor = "text-rose-600 font-semibold"
        } else if (daysRemaining <= 60) {
            healthClass = "progress-warning"
            healthText = `${daysRemaining} days left`
            healthTextColor = "text-amber-600 font-medium"
        } else {
            healthClass = "progress-healthy"
            healthText = `${daysRemaining} days left`
            healthTextColor = "text-slate-500"
        }
    }

    // Format currency (e.g., LKR 46M)
    const formattedValue = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'LKR',
        notation: "compact",
        maximumFractionDigits: 1
    }).format(contractValue)

    // Ensure progress is bounded 0-100
    const safeProgress = Math.min(Math.max(progress, 0), 100)

    // Calculate animation delay for stagger effect (max out at 4 to prevent crazy delays)
    const staggerDelayClass = index % 5 === 0 ? "animate-fade-in-up"
        : `animate-fade-in-up-delay-${Math.min(index % 5, 4)}`

    return (
        <Link href={`/dashboard/projects/${id}`} className={`block group h-full ${staggerDelayClass}`}>
            <div className={cn(
                "glass-card-solid rounded-2xl p-5 sm:p-6 transition-all duration-300 relative overflow-hidden",
                "hover:-translate-y-1 flex flex-col h-full min-h-[14rem]",
                statusConfig.cardClass
            )}>
                {/* Header: Inline Status & Days Remaining */}
                <div className="flex items-center justify-between mb-3 mt-1 text-xs">
                    <div className="flex items-center gap-1.5">
                        <span className={cn("h-2 w-2 rounded-full", statusConfig.dotClass)} />
                        <span className={cn("capitalize tracking-wide", statusConfig.textClass)}>
                            {status.replace("_", " ")}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5 opacity-90">
                        <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                        <span className={healthTextColor}>
                            {healthText}
                        </span>
                    </div>
                </div>

                {/* Title & Code */}
                <div className="mb-4 flex-1">
                    <h4 className="text-lg font-bold text-slate-900 leading-tight mb-1 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                        {name}
                    </h4>
                    <span className="text-xs text-slate-500 font-mono tracking-tight">{contractNo}</span>
                </div>

                {/* Progress Section (Thinner, subtle) */}
                <div className="mb-5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 border border-slate-200/50">
                        <div
                            className={cn("h-full rounded-full transition-all duration-1000 ease-out", healthClass)}
                            style={{ width: `${safeProgress}%` }}
                        />
                    </div>
                </div>

                {/* Meta Information - Inline styling */}
                <div className="flex items-center flex-wrap gap-x-4 gap-y-2 pt-4 border-t border-slate-100 mt-auto relative">
                    <div className="flex items-center gap-1.5 text-slate-500">
                        <Wallet className="h-3.5 w-3.5" />
                        <span className="text-xs font-semibold text-slate-700">{formattedValue}</span>
                    </div>

                    {location && (
                        <div className="flex items-center gap-1.5 text-slate-500 max-w-[50%]" title={location}>
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="text-xs font-medium truncate">{location}</span>
                        </div>
                    )}

                    {workersCount > 0 && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                            <Users className="h-3.5 w-3.5" />
                            <span className="text-xs font-medium">{workersCount} Workers</span>
                        </div>
                    )}

                    {/* Fixed position arrow in bottom right corner */}
                    <div className="absolute bottom-1 right-0 opacity-0 group-hover:opacity-100 transform -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                        <div className="text-indigo-600 p-1.5 rounded-full bg-indigo-50">
                            <ArrowRight className="h-4 w-4" />
                        </div>
                    </div>
                </div>
            </div>
        </Link>
    )
}
