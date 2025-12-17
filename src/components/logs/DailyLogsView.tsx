"use client"

import { useState } from "react"
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isToday,
  isAfter,
  startOfDay
} from "date-fns"
import { ChevronLeft, ChevronRight, CalendarDays, ArrowDown, ImageIcon, Cloud, CloudRain, CloudLightning, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog"
import { NewLogDialog } from "@/components/logs/NewLogDialog"
import { WeatherUploadDialog } from "@/components/logs/WeatherUploadDialog"
import { UseMaterialDialog } from "@/components/logs/UseMaterialDialog"
import Image from "next/image"

interface DailyLogsViewProps {
  logs: any[]
  projectId: string
  inventory: any[]
}

export function DailyLogsView({ logs, projectId, inventory }: DailyLogsViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  // Get days for the calendar grid
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd
  })

  // Navigation handlers
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1))
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1))

  // Find log for selected date
  const selectedLog = selectedDate ? logs?.find(log => isSameDay(new Date(log.date), selectedDate)) : null

  // Helper to check if a date has a log
  const getLogForDate = (date: Date) => logs?.find(log => isSameDay(new Date(log.date), date))

  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
    setIsDialogOpen(true)
  }

  // Icons mapping
  const getWeatherIcon = (condition: string | undefined) => {
    switch (condition) {
      case 'heavy_rain': return <CloudLightning className="h-3 w-3 text-red-500" />
      case 'light_rain': return <CloudRain className="h-3 w-3 text-blue-400" />
      case 'cloudy': return <Cloud className="h-3 w-3 text-slate-400" />
      default: return <Sun className="h-3 w-3 text-amber-500" />
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* FULL WIDTH Calendar Section */}
      <div className="w-full space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Calendar Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-xl font-semibold text-slate-900">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" onClick={prevMonth} className="h-9 w-9">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={nextMonth} className="h-9 w-9">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="p-6">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 mb-4">
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                <div key={day} className="text-center text-sm font-semibold text-slate-500 uppercase tracking-wide">
                  <span className="hidden md:inline">{day}</span>
                  <span className="md:hidden">{day.slice(0, 3)}</span>
                </div>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200">
              {calendarDays.map((day, i) => {
                const isCurrentMonth = isSameMonth(day, currentMonth)
                const log = getLogForDate(day)
                const isTodayDate = isToday(day)

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => handleDateClick(day)}
                    className={`
                      relative h-32 w-full flex flex-col items-start justify-start p-3 transition-colors bg-white hover:bg-slate-50
                      ${!isCurrentMonth ? 'bg-slate-50/50 text-slate-400' : 'text-slate-700'}
                    `}
                  >
                    <div className={`
                      text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full mb-2
                      ${isTodayDate ? 'bg-indigo-600 text-white' : ''}
                    `}>
                      {format(day, 'd')}
                    </div>

                    {log && (
                      <div className="w-full">
                        <div className="flex items-center gap-1.5 mb-1">
                          {getWeatherIcon(log.weather_condition)}
                          <span className="text-[10px] uppercase font-bold text-slate-500 truncate">
                            {log.weather_condition?.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="px-2 py-1 bg-indigo-50 border border-indigo-100 rounded text-xs font-medium text-indigo-700 truncate w-full text-left">
                          Log #{log.id.slice(0, 4)}
                        </div>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* DETAILS DIALOG (MODAL) */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
          <DialogHeader className="mb-4">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <CalendarDays className="h-6 w-6 text-indigo-500" />
              {selectedDate && format(selectedDate, 'EEEE, MMMM do, yyyy')}
            </DialogTitle>
            <DialogDescription>
              Daily site progress report and details.
            </DialogDescription>
          </DialogHeader>

          {selectedLog ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Log #{selectedLog.id.slice(0, 8)}</h3>
                  <span className="text-xs text-slate-500">Recorded at {new Date(selectedLog.created_at).toLocaleTimeString()}</span>
                </div>
                <Badge variant="outline" className={
                  selectedLog.weather_condition === 'heavy_rain' ? 'bg-red-50 text-red-700 border-red-200' :
                    'bg-white text-slate-600'
                }>
                  {selectedLog.weather_condition?.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>

              <div className="space-y-4">
                {/* 1. WORK DESCRIPTION */}
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1">Work Description</h4>
                  <div className="text-slate-700 whitespace-pre-line text-sm leading-relaxed p-3 bg-slate-50 rounded-md">
                    {selectedLog.work_description}
                  </div>
                </div>

                {/* 2. MATERIAL USAGE SECTION */}
                {selectedLog.daily_material_usage && selectedLog.daily_material_usage.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                      <ArrowDown className="h-4 w-4 text-indigo-500" /> Material Deducted
                    </h4>
                    <div className="bg-slate-50 rounded-lg border border-slate-100 p-1">
                      <ul className="divide-y divide-slate-100">
                        {selectedLog.daily_material_usage.map((usage: any) => (
                          <li key={usage.id} className="flex justify-between p-2 text-sm">
                            <span className="text-slate-600">{usage.inventory?.item_name || 'Item Removed'}</span>
                            <span className="font-mono font-medium text-slate-900">
                              -{usage.quantity_used} <span className="text-xs text-slate-400">{usage.inventory?.unit}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* 3. WEATHER EVIDENCE GALLERY */}
                {selectedLog.weather_evidence && selectedLog.weather_evidence.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-blue-500" /> Weather Proof
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {selectedLog.weather_evidence.map((evidence: any) => (
                        <a key={evidence.id} href={evidence.image_url} target="_blank" rel="noopener noreferrer" className="group relative aspect-video rounded overflow-hidden border">
                          <Image
                            src={evidence.image_url}
                            alt="Evidence"
                            fill
                            className="object-cover group-hover:scale-105 transition-transform"
                          />
                          {evidence.notes && (
                            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] p-1 truncate">
                              {evidence.notes}
                            </div>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-6 border-t mt-6">
                <WeatherUploadDialog projectId={projectId} logId={selectedLog.id} />
                <UseMaterialDialog projectId={projectId} logId={selectedLog.id} inventory={inventory || []} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-slate-50 p-4 rounded-full shadow-sm mb-4">
                <CalendarDays className="h-10 w-10 text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-2">No Log for this Day</h3>
              {selectedDate && (
                <>
                  <p className="text-slate-500 max-w-xs mb-8">
                    You haven't recorded any progress for <br />
                    <span className="font-semibold text-slate-900">{format(selectedDate, 'MMMM do, yyyy')}</span>.
                  </p>
                  {isAfter(startOfDay(selectedDate), startOfDay(new Date())) ? (
                    <div className="text-amber-600 bg-amber-50 px-6 py-3 rounded-lg text-sm font-medium border border-amber-100">
                      Cannot add logs for future dates
                    </div>
                  ) : (
                    <div className="scale-110">
                      <NewLogDialog projectId={projectId} defaultDate={selectedDate} />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
