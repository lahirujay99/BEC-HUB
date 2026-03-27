import Link from "next/link"
import { Badge } from "@/components/ui/badge"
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
                badge: "bg-[#2D8B5F]/10 text-[#2D8B5F] border-[#2D8B5F]/20",
                cardClass: "project-card-active card-hover-glow-active",
            }
        case "pending":
        case "suspended":
            return {
                badge: "bg-[#D97706]/10 text-[#D97706] border-[#D97706]/20",
                cardClass: "project-card-pending card-hover-glow-pending",
            }
        case "completed":
            return {
                badge: "bg-[#1B3A6B]/10 text-[#1B3A6B] border-[#1B3A6B]/20",
                cardClass: "project-card-completed card-hover-glow-completed",
            }
        default:
            return {
                badge: "bg-[#6B7280]/10 text-[#6B7280] border-[#6B7280]/20",
                cardClass: "project-card-default card-hover-glow-default",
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
    let healthTextColor = "text-[#1B3A6B]"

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

    // Format currency (e.g., LKR 2.5M)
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
                "glass-card-solid rounded-xl p-6 transition-all duration-300 relative overflow-hidden",
                "hover:-translate-y-1 flex flex-col h-full",
                statusConfig.cardClass
            )}>
                {/* Header: Badge & Days Remaining */}
                <div className="flex items-start justify-between mb-4">
                    <Badge
                        variant="outline"
                        className={cn("font-semibold text-xs uppercase tracking-wide", statusConfig.badge)}
                    >
                        {status.replace("_", " ")}
                    </Badge>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <CalendarClock className="h-3.5 w-3.5" />
                        <span className={healthTextColor}>
                            {healthText}
                        </span>
                    </div>
                </div>

                {/* Title & Code */}
                <div className="mb-5 flex-1">
                    <h4 className="text-base font-bold text-slate-900 leading-tight mb-1 line-clamp-2 group-hover:text-[#1B3A6B] transition-colors">
                        {name}
                    </h4>
                    <span className="text-xs text-slate-400 font-mono">{contractNo}</span>
                </div>

                {/* Progress Section */}
                <div className="mb-6">
                    <div className="flex justify-between items-end mb-1.5">
                        <span className="text-xs font-semibold text-slate-700">Completion</span>
                        <span className="text-sm font-bold text-slate-900">{safeProgress}%</span>
                    </div>
                    {/* ENHANCED: Added border and darker background to make 0% track visible */}
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 border border-slate-300/50 shadow-inner">
                        <div
                            className={cn("h-full rounded-full transition-all duration-1000 ease-out", healthClass)}
                            style={{ width: `${safeProgress}%` }}
                        />
                    </div>
                </div>

                {/* Meta Chips - ENHANCED: Stacked vertically for better readability on long text */}
                <div className="flex flex-col gap-2 pt-4 border-t border-slate-100/80 mt-auto relative">
                    <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 text-slate-600 self-start">
                        <Wallet className="h-4 w-4 text-slate-400" />
                        <span className="text-xs font-semibold text-slate-700 font-mono">{formattedValue}</span>
                    </div>

                    {location && (
                        <div className="flex items-start gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 text-slate-600 max-w-[85%]" title={location}>
                            <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                            <span className="text-xs font-medium leading-relaxed line-clamp-1">{location}</span>
                        </div>
                    )}

                    {workersCount > 0 && (
                        <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 text-slate-600 self-start">
                            <Users className="h-4 w-4 text-slate-400" />
                            <span className="text-xs font-medium">{workersCount} Active Workers</span>
                        </div>
                    )}

                    {/* Fixed position arrow in bottom right corner */}
                    <div className="absolute bottom-0 right-0 opacity-0 group-hover:opacity-100 transform -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                        <div className="text-[#1B3A6B] p-1.5 rounded-full bg-[#1B3A6B]/10 border border-[#1B3A6B]/20">
                            <ArrowRight className="h-4 w-4" />
                        </div>
                    </div>
                </div>
            </div>
        </Link>
    )
}

