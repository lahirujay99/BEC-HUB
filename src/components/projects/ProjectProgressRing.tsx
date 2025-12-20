'use client'

import { cn } from "@/lib/utils"

interface ProjectProgressRingProps {
  value: number
  max: number
  size?: number
  strokeWidth?: number
  label?: string
  sublabel?: string
  color?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'purple'
  className?: string
}

const colorMap = {
  indigo: { stroke: 'stroke-indigo-500', text: 'text-indigo-600', bg: 'text-indigo-100' },
  emerald: { stroke: 'stroke-emerald-500', text: 'text-emerald-600', bg: 'text-emerald-100' },
  amber: { stroke: 'stroke-amber-500', text: 'text-amber-600', bg: 'text-amber-100' },
  rose: { stroke: 'stroke-rose-500', text: 'text-rose-600', bg: 'text-rose-100' },
  cyan: { stroke: 'stroke-cyan-500', text: 'text-cyan-600', bg: 'text-cyan-100' },
  purple: { stroke: 'stroke-purple-500', text: 'text-purple-600', bg: 'text-purple-100' },
}

export function ProjectProgressRing({
  value,
  max,
  size = 120,
  strokeWidth = 10,
  label,
  sublabel,
  color = 'indigo',
  className
}: ProjectProgressRingProps) {
  const percentage = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const strokeDashoffset = circumference - (percentage / 100) * circumference
  const colors = colorMap[color]

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={colors.bg}
          strokeWidth={strokeWidth}
          stroke="currentColor"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={cn(colors.stroke, "transition-all duration-1000 ease-out")}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("text-2xl font-bold", colors.text)}>
          {label || `${Math.round(percentage)}%`}
        </span>
        {sublabel && (
          <span className="text-xs text-slate-500 mt-0.5">{sublabel}</span>
        )}
      </div>
    </div>
  )
}
