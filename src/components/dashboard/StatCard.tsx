import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"
import { AnimatedCounter } from "./AnimatedCounter"

interface StatCardProps {
    title: string
    value: number
    prefix?: string
    suffix?: string
    trend?: {
        value: string
        isPositive: boolean
    }
    icon: LucideIcon
    color: "indigo" | "emerald" | "amber" | "rose"
    delay?: number
}

const colorMap = {
    indigo: "#6366f1",
    emerald: "#10b981",
    amber: "#f59e0b",
    rose: "#f43f5e",
}

const colorClasses = {
    indigo: {
        accent: "stat-accent-indigo",
        iconBg: "icon-bg-indigo",
    },
    emerald: {
        accent: "stat-accent-emerald",
        iconBg: "icon-bg-emerald",
    },
    amber: {
        accent: "stat-accent-amber",
        iconBg: "icon-bg-amber",
    },
    rose: {
        accent: "stat-accent-rose",
        iconBg: "icon-bg-rose",
    },
}

const delayClasses: Record<number, string> = {
    1: "animate-fade-in-up-delay-1",
    2: "animate-fade-in-up-delay-2",
    3: "animate-fade-in-up-delay-3",
    4: "animate-fade-in-up-delay-4",
}

export function StatCard({
    title,
    value,
    prefix = "",
    suffix = "",
    trend,
    icon: Icon,
    color,
    delay = 1,
}: StatCardProps) {
    const { accent, iconBg } = colorClasses[color]

    return (
        <div
            className={cn(
                "glass-card relative overflow-hidden rounded-2xl p-6 hover-elevate",
                accent,
                delayClasses[delay]
            )}
        >
            <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-slate-500">{title}</span>
                <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", iconBg)}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>

            <div className="text-3xl font-extrabold text-slate-900 mb-2">
                <AnimatedCounter
                    value={value}
                    duration={1.5}
                    prefix={prefix}
                    suffix={suffix}
                />
            </div>

            {trend && (
                <div
                    className={cn(
                        "flex items-center gap-1.5 text-sm font-medium",
                        trend.isPositive ? "text-emerald-600" : "text-rose-600"
                    )}
                >
                    <span>{trend.isPositive ? "↑" : "↓"}</span>
                    <span>{trend.value}</span>
                </div>
            )}
        </div>
    )
}
