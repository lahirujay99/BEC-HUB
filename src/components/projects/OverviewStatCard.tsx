import { Card, CardContent } from "@/components/ui/card"
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface OverviewStatCardProps {
    title: string
    value: string | number
    subtitle?: string
    icon: LucideIcon
    color: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'purple' | 'slate'
    trend?: {
        value: string
        isPositive?: boolean
    }
}

const colorMap = {
    indigo: {
        bg: "bg-indigo-50/50",
        border: "border-l-indigo-500",
        icon: "text-indigo-600",
        iconBg: "bg-indigo-100 ring-indigo-200/50",
        value: "text-indigo-700"
    },
    emerald: {
        bg: "bg-emerald-50/50",
        border: "border-l-emerald-500",
        icon: "text-emerald-600",
        iconBg: "bg-emerald-100 ring-emerald-200/50",
        value: "text-emerald-700"
    },
    amber: {
        bg: "bg-amber-50/50",
        border: "border-l-amber-500",
        icon: "text-amber-600",
        iconBg: "bg-amber-100 ring-amber-200/50",
        value: "text-amber-700"
    },
    rose: {
        bg: "bg-rose-50/50",
        border: "border-l-rose-500",
        icon: "text-rose-600",
        iconBg: "bg-rose-100 ring-rose-200/50",
        value: "text-rose-700"
    },
    cyan: {
        bg: "bg-cyan-50/50",
        border: "border-l-cyan-500",
        icon: "text-cyan-600",
        iconBg: "bg-cyan-100 ring-cyan-200/50",
        value: "text-cyan-700"
    },
    purple: {
        bg: "bg-purple-50/50",
        border: "border-l-purple-500",
        icon: "text-purple-600",
        iconBg: "bg-purple-100 ring-purple-200/50",
        value: "text-purple-700"
    },
    slate: {
        bg: "bg-slate-50/50",
        border: "border-l-slate-500",
        icon: "text-slate-600",
        iconBg: "bg-slate-100 ring-slate-200/50",
        value: "text-slate-700"
    }
}

export function OverviewStatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    color,
    trend
}: OverviewStatCardProps) {
    const colors = colorMap[color]

    return (
        <Card className={cn(
            "relative overflow-hidden transition-all duration-300",
            "hover:shadow-lg hover:-translate-y-0.5",
            "border-l-4",
            colors.bg,
            colors.border
        )}>
            <CardContent className="p-5">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                            {title}
                        </p>
                        <p className={cn("text-2xl font-bold", colors.value)}>
                            {value}
                        </p>
                        {subtitle && (
                            <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
                        )}
                        {trend && (
                            <div className={cn(
                                "flex items-center gap-1 mt-2 text-xs font-medium",
                                trend.isPositive ? "text-emerald-600" : "text-slate-500"
                            )}>
                                {trend.isPositive ? (
                                    <TrendingUp className="h-3 w-3" />
                                ) : (
                                    <TrendingDown className="h-3 w-3" />
                                )}
                                {trend.value}
                            </div>
                        )}
                    </div>
                    <div className={cn("rounded-xl p-3.5 ring-1", colors.iconBg)}>
                        <Icon className={cn("h-5 w-5", colors.icon)} />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
