'use client'

import { useMemo, useState } from "react"
import { ProjectTask } from "@/app/dashboard/projects/[id]/programme/actions"
import {
    differenceInDays,
    parseISO,
    startOfMonth,
    endOfMonth,
    addMonths,
    format,
    eachMonthOfInterval,
    isWithinInterval,
} from "date-fns"

type ZoomLevel = 'month' | 'quarter' | 'year'

const ZOOM_CONFIG = {
    month: { daysPerPixel: 1.2, label: 'Month' },
    quarter: { daysPerPixel: 3, label: 'Quarter' },
    year: { daysPerPixel: 8, label: 'Year' },
}

const ROW_HEIGHT = 40
const HEADER_HEIGHT = 50
const BAR_HEIGHT = 18
const BAR_Y_OFFSET = (ROW_HEIGHT - BAR_HEIGHT) / 2

export function GanttChart({
    tasks,
    projectStartDate,
    projectEndDate,
}: {
    tasks: ProjectTask[]
    projectStartDate: string | null
    projectEndDate: string | null
}) {
    const [zoom, setZoom] = useState<ZoomLevel>('month')

    // Calculate timeline boundaries
    const { timelineStart, timelineEnd, months, totalDays, totalWidth } = useMemo(() => {
        if (tasks.length === 0) {
            const now = new Date()
            const start = startOfMonth(now)
            const end = endOfMonth(addMonths(now, 6))
            const months = eachMonthOfInterval({ start, end })
            const totalDays = differenceInDays(end, start)
            return {
                timelineStart: start,
                timelineEnd: end,
                months,
                totalDays,
                totalWidth: totalDays / ZOOM_CONFIG[zoom].daysPerPixel,
            }
        }

        // Find min start date and max end date from tasks
        const dates = tasks.flatMap(t => [parseISO(t.start_date), parseISO(t.end_date)])
        const minDate = new Date(Math.min(...dates.map(d => d.getTime())))
        const maxDate = new Date(Math.max(...dates.map(d => d.getTime())))

        // Add some padding (1 month on each side)
        const start = startOfMonth(addMonths(minDate, -1))
        const end = endOfMonth(addMonths(maxDate, 1))
        const months = eachMonthOfInterval({ start, end })
        const totalDays = differenceInDays(end, start)

        return {
            timelineStart: start,
            timelineEnd: end,
            months,
            totalDays,
            totalWidth: totalDays / ZOOM_CONFIG[zoom].daysPerPixel,
        }
    }, [tasks, zoom])

    // Calculate position and width for a task bar
    const getBarStyle = (task: ProjectTask) => {
        const startDate = parseISO(task.start_date)
        const endDate = parseISO(task.end_date)
        const offsetDays = differenceInDays(startDate, timelineStart)
        const durationDays = Math.max(1, differenceInDays(endDate, startDate))

        const left = offsetDays / ZOOM_CONFIG[zoom].daysPerPixel
        const width = Math.max(durationDays / ZOOM_CONFIG[zoom].daysPerPixel, 4)

        return { left, width }
    }

    // Check if "today" is within timeline
    const today = new Date()
    const todayInTimeline = isWithinInterval(today, {
        start: timelineStart,
        end: timelineEnd,
    })
    const todayOffset = todayInTimeline
        ? differenceInDays(today, timelineStart) / ZOOM_CONFIG[zoom].daysPerPixel
        : null

    // Group months by half-year for the top header
    const halfYears = useMemo(() => {
        const groups: { label: string; startX: number; width: number }[] = []
        let currentLabel = ''
        let currentStart = 0

        months.forEach((monthDate, i) => {
            const monthNum = monthDate.getMonth()
            const year = monthDate.getFullYear()
            const half = monthNum < 6 ? 'Half 1' : 'Half 2'
            const label = `${half}, ${year}`

            const monthStartDays = differenceInDays(monthDate, timelineStart)
            const monthEndDays = differenceInDays(
                i < months.length - 1 ? months[i + 1] : timelineEnd,
                timelineStart
            )
            const monthStartX = monthStartDays / ZOOM_CONFIG[zoom].daysPerPixel
            const monthWidth = (monthEndDays - monthStartDays) / ZOOM_CONFIG[zoom].daysPerPixel

            if (label !== currentLabel) {
                if (currentLabel) {
                    groups[groups.length - 1].width = monthStartX - groups[groups.length - 1].startX
                }
                groups.push({ label, startX: monthStartX, width: monthWidth })
                currentLabel = label
            }
        })

        // Close last group
        if (groups.length > 0) {
            groups[groups.length - 1].width =
                totalWidth - groups[groups.length - 1].startX
        }

        return groups
    }, [months, timelineStart, timelineEnd, zoom, totalWidth])

    const chartHeight = HEADER_HEIGHT + tasks.length * ROW_HEIGHT + 20

    return (
        <div className="relative">
            {/* Zoom Controls */}
            <div className="absolute top-2 right-3 z-10 flex items-center gap-1 bg-white/90 backdrop-blur-sm border rounded-lg p-0.5 shadow-sm">
                {(Object.keys(ZOOM_CONFIG) as ZoomLevel[]).map(level => (
                    <button
                        key={level}
                        onClick={() => setZoom(level)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${zoom === level
                                ? 'bg-indigo-100 text-indigo-700 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        {ZOOM_CONFIG[level].label}
                    </button>
                ))}
            </div>

            {/* Scrollable Chart */}
            <div className="overflow-x-auto overflow-y-auto max-h-[70vh]">
                <div style={{ width: totalWidth, minWidth: '100%' }}>
                    {/* Timeline Header */}
                    <div
                        className="sticky top-0 z-[5] bg-slate-50 border-b border-slate-200"
                        style={{ height: HEADER_HEIGHT }}
                    >
                        {/* Half-year row */}
                        <div className="relative h-[24px] border-b border-slate-100">
                            {halfYears.map((hy, i) => (
                                <div
                                    key={i}
                                    className="absolute top-0 h-full flex items-center justify-center text-[10px] font-semibold text-slate-500 uppercase tracking-wider border-r border-slate-100"
                                    style={{ left: hy.startX, width: hy.width }}
                                >
                                    {hy.label}
                                </div>
                            ))}
                        </div>

                        {/* Month row */}
                        <div className="relative h-[26px]">
                            {months.map((monthDate, i) => {
                                const monthStartDays = differenceInDays(monthDate, timelineStart)
                                const monthEndDays = differenceInDays(
                                    i < months.length - 1
                                        ? months[i + 1]
                                        : timelineEnd,
                                    timelineStart
                                )
                                const x = monthStartDays / ZOOM_CONFIG[zoom].daysPerPixel
                                const w = (monthEndDays - monthStartDays) / ZOOM_CONFIG[zoom].daysPerPixel

                                return (
                                    <div
                                        key={i}
                                        className="absolute top-0 h-full flex items-center justify-center text-[10px] font-medium text-slate-500 border-r border-slate-100"
                                        style={{ left: x, width: w }}
                                    >
                                        {format(monthDate, zoom === 'year' ? 'MMM' : 'MMM yy')}
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Task Rows */}
                    <div className="relative" style={{ height: tasks.length * ROW_HEIGHT }}>
                        {/* Grid lines (per month) */}
                        {months.map((monthDate, i) => {
                            const x =
                                differenceInDays(monthDate, timelineStart) /
                                ZOOM_CONFIG[zoom].daysPerPixel
                            return (
                                <div
                                    key={i}
                                    className="absolute top-0 bottom-0 border-l border-slate-100"
                                    style={{ left: x }}
                                />
                            )
                        })}

                        {/* Row backgrounds */}
                        {tasks.map((_, i) => (
                            <div
                                key={i}
                                className={`absolute left-0 right-0 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                                    }`}
                                style={{ top: i * ROW_HEIGHT, height: ROW_HEIGHT }}
                            />
                        ))}

                        {/* Today line */}
                        {todayOffset !== null && (
                            <div
                                className="absolute top-0 bottom-0 z-[3] border-l-2 border-red-400"
                                style={{ left: todayOffset }}
                            >
                                <div className="absolute -top-0.5 -left-[9px] bg-red-400 text-white text-[8px] font-bold px-1 rounded-sm">
                                    TODAY
                                </div>
                            </div>
                        )}

                        {/* Task Bars */}
                        {tasks.map((task, i) => {
                            const { left, width } = getBarStyle(task)
                            const top = i * ROW_HEIGHT + BAR_Y_OFFSET

                            if (task.is_milestone) {
                                // Milestone diamond
                                return (
                                    <div
                                        key={task.id}
                                        className="absolute z-[2] group"
                                        style={{
                                            left: left - 8,
                                            top: top + BAR_HEIGHT / 2 - 8,
                                        }}
                                    >
                                        <div
                                            className="w-4 h-4 bg-slate-700 rotate-45 shadow-md border border-slate-600 transition-transform group-hover:scale-125"
                                        />
                                        {/* Tooltip */}
                                        <div className="absolute left-6 top-1/2 -translate-y-1/2 hidden group-hover:block bg-slate-800 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap z-10">
                                            {task.task_name}
                                            <br />
                                            <span className="text-slate-300">
                                                {format(parseISO(task.end_date), 'dd MMM yyyy')}
                                            </span>
                                        </div>
                                    </div>
                                )
                            }

                            // Regular task bar
                            return (
                                <div
                                    key={task.id}
                                    className="absolute z-[2] group"
                                    style={{
                                        left,
                                        top,
                                        width: Math.max(width, 4),
                                        height: BAR_HEIGHT,
                                    }}
                                >
                                    {/* Background bar */}
                                    <div className="absolute inset-0 bg-teal-500/80 rounded-sm shadow-sm border border-teal-600/30 transition-all group-hover:shadow-md group-hover:bg-teal-500" />

                                    {/* Progress fill */}
                                    {task.progress > 0 && (
                                        <div
                                            className="absolute top-0 left-0 bottom-0 bg-teal-700/50 rounded-l-sm"
                                            style={{ width: `${task.progress}%` }}
                                        />
                                    )}

                                    {/* Bar label (only if wide enough) */}
                                    {width > 60 && (
                                        <div className="absolute inset-0 flex items-center px-2 text-[10px] font-medium text-white truncate pointer-events-none">
                                            {task.task_name}
                                        </div>
                                    )}

                                    {/* Tooltip */}
                                    <div className="absolute left-0 -top-[52px] hidden group-hover:block bg-slate-800 text-white text-xs p-2 rounded shadow-lg whitespace-nowrap z-10">
                                        <div className="font-semibold">{task.task_name}</div>
                                        <div className="text-slate-300 mt-0.5">
                                            {format(parseISO(task.start_date), 'dd MMM yy')} → {format(parseISO(task.end_date), 'dd MMM yy')}
                                        </div>
                                        <div className="text-slate-300">
                                            {task.duration_days} days • {task.progress}% complete
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>
    )
}
