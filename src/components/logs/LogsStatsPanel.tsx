'use client'

import { isSameMonth } from 'date-fns'
import { Sun, CloudRain, CloudLightning, Cloud, HardHat, Truck, Calendar } from 'lucide-react'
import type { DailyLog } from '@/types/daily-logs'

interface LogsStatsPanelProps {
    logs: DailyLog[]
    currentMonth: Date
}

export function LogsStatsPanel({ logs, currentMonth }: LogsStatsPanelProps) {
    // Filter logs for the current displayed month
    const monthLogs = logs.filter(log => isSameMonth(new Date(log.date), currentMonth))

    const totalLogs = monthLogs.length

    const weatherCounts = {
        sunny: monthLogs.filter(l => l.weather_condition === 'sunny').length,
        cloudy: monthLogs.filter(l => l.weather_condition === 'cloudy').length,
        light_rain: monthLogs.filter(l => l.weather_condition === 'light_rain').length,
        heavy_rain: monthLogs.filter(l => l.weather_condition === 'heavy_rain').length,
    }

    const totalWorkers = monthLogs.reduce((sum, log) => {
        return sum + (log.daily_labour?.reduce((s, l) => s + l.count, 0) || 0)
    }, 0)

    const totalEquipmentHours = monthLogs.reduce((sum, log) => {
        return sum + (log.daily_equipment?.reduce((s, e) => s + (e.hours_worked || 0), 0) || 0)
    }, 0)

    const materialCount = monthLogs.reduce((sum, log) => {
        return sum + (log.daily_material_usage?.length || 0)
    }, 0)

    const stats = [
        {
            label: 'Total Logs',
            value: totalLogs,
            icon: <Calendar className="h-4 w-4 text-indigo-500" />,
            color: 'bg-indigo-50 border-indigo-100',
        },
        {
            label: 'Sunny Days',
            value: weatherCounts.sunny,
            icon: <Sun className="h-4 w-4 text-amber-500" />,
            color: 'bg-amber-50 border-amber-100',
        },
        {
            label: 'Rain Days',
            value: weatherCounts.light_rain + weatherCounts.heavy_rain,
            icon: <CloudRain className="h-4 w-4 text-blue-500" />,
            color: 'bg-blue-50 border-blue-100',
        },
        {
            label: 'Halted Days',
            value: weatherCounts.heavy_rain,
            icon: <CloudLightning className="h-4 w-4 text-red-500" />,
            color: 'bg-red-50 border-red-100',
        },
        {
            label: 'Total Workers',
            value: totalWorkers,
            icon: <HardHat className="h-4 w-4 text-orange-500" />,
            color: 'bg-orange-50 border-orange-100',
        },
        {
            label: 'Equip. Hours',
            value: totalEquipmentHours.toFixed(1),
            icon: <Truck className="h-4 w-4 text-emerald-500" />,
            color: 'bg-emerald-50 border-emerald-100',
        },
    ]

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {stats.map((stat) => (
                <div
                    key={stat.label}
                    className={`flex items-center gap-3 p-3 rounded-xl border ${stat.color} transition-all hover:shadow-sm`}
                >
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                        {stat.icon}
                    </div>
                    <div>
                        <p className="text-lg font-bold text-slate-900 leading-tight">{stat.value}</p>
                        <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">{stat.label}</p>
                    </div>
                </div>
            ))}
        </div>
    )
}
