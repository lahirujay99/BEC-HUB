"use client"

import { cn } from "@/lib/utils"

interface ProgressBarProps {
    value: number
    max?: number
    className?: string
    showLabel?: boolean
}

export function ProgressBar({ value, max = 100, className, showLabel = true }: ProgressBarProps) {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

    return (
        <div className={cn("w-full", className)}>
            {showLabel && (
                <div className="flex justify-between mb-2">
                    <span className="text-sm text-slate-500">Progress</span>
                    <span className="text-sm font-semibold text-slate-900">{Math.round(percentage)}%</span>
                </div>
            )}
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                    className="h-full rounded-full progress-gradient transition-all duration-1000 ease-out"
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    )
}
