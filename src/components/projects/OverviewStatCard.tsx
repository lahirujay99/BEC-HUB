import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LucideIcon } from "lucide-react"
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
        bg: "bg-indigo-50",
        icon: "text-indigo-600",
        iconBg: "bg-indigo-100",
        value: "text-indigo-700"
    },
    emerald: {
        bg: "bg-emerald-50",
        icon: "text-emerald-600",
        iconBg: "bg-emerald-100",
        value: "text-emerald-700"
    },
    amber: {
        bg: "bg-amber-50",
        icon: "text-amber-600",
        iconBg: "bg-amber-100",
        value: "text-amber-700"
    },
    rose: {
        bg: "bg-rose-50",
        icon: "text-rose-600",
        iconBg: "bg-rose-100",
        value: "text-rose-700"
    },
    cyan: {
        bg: "bg-cyan-50",
        icon: "text-cyan-600",
        iconBg: "bg-cyan-100",
        value: "text-cyan-700"
    },
    purple: {
        bg: "bg-purple-50",
        icon: "text-purple-600",
        iconBg: "bg-purple-100",
        value: "text-purple-700"
    },
    slate: {
        bg: "bg-slate-50",
        icon: "text-slate-600",
        iconBg: "bg-slate-100",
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
        <Card className={cn("relative overflow-hidden transition-all duration-300 hover:shadow-md", colors.bg)}>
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
                            <p className={cn(
                                "text-xs mt-2 font-medium",
                                trend.isPositive ? "text-emerald-600" : "text-slate-500"
                            )}>
                                {trend.value}
                            </p>
                        )}
                    </div>
                    <div className={cn("rounded-xl p-3", colors.iconBg)}>
                        <Icon className={cn("h-5 w-5", colors.icon)} />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
