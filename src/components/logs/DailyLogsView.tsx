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
  isBefore,
  addDays,
  parseISO,
  startOfDay
} from "date-fns"
import {
  ChevronLeft, ChevronRight, CalendarDays, ArrowDown, ImageIcon,
  Cloud, CloudRain, CloudLightning, Sun, Trash2, HardHat, Truck,
  UserCheck, MapPin, Activity
} from "lucide-react"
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
import { EditLogDialog } from "@/components/logs/EditLogDialog"
import { WeatherUploadDialog } from "@/components/logs/WeatherUploadDialog"
import { UseMaterialDialog } from "@/components/logs/UseMaterialDialog"
import { LabourDialog } from "@/components/logs/LabourDialog"
import { EquipmentDialog } from "@/components/logs/EquipmentDialog"
import { VisitorDialog } from "@/components/logs/VisitorDialog"
import { DprUploadDialog } from "@/components/logs/DprUploadDialog"
import { LogsStatsPanel } from "@/components/logs/LogsStatsPanel"
import { ExportLogsButton } from "@/components/logs/ExportLogsButton"
import { deleteDailyLog, deleteLabourEntry, deleteEquipmentEntry, deleteVisitorEntry, deleteDprDocument } from "@/app/dashboard/projects/[id]/logs/actions"
import { toast } from "sonner"
import Image from "next/image"
import type { DailyLog, InventoryItem } from "@/types/daily-logs"
import { FileText, Download } from "lucide-react"

interface DailyLogsViewProps {
  logs: DailyLog[]
  projectId: string
  inventory: InventoryItem[]
  isReadOnly?: boolean
  awardDate?: string | null
  durationDays?: number | null
}

export function DailyLogsView({ logs, projectId, inventory, isReadOnly = false, awardDate, durationDays }: DailyLogsViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Contract period calculations
  const contractStart = awardDate ? startOfDay(parseISO(awardDate)) : null;
  const contractEnd = contractStart && durationDays ? addDays(contractStart, durationDays) : null;

  // Function to check if a day is outside the allowed logging period
  // Allowed period: between contract start and min(contract end, today)
  const isOutsideContract = (date: Date) => {
    const day = startOfDay(date);
    const today = startOfDay(new Date());

    // Future dates are always blocked
    if (isAfter(day, today)) return true;

    // Before contract start is blocked
    if (contractStart && isBefore(day, contractStart)) return true;

    // After contract end is blocked
    if (contractEnd && isAfter(day, contractEnd)) return true;

    return false;
  };

  // Calendar grid
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd
  })

  // Navigation
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1))
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1))
  const goToToday = () => setCurrentMonth(new Date()) // #9 Today button

  // Helpers
  const selectedLog = selectedDate
    ? logs?.find(log => isSameDay(new Date(log.date), selectedDate))
    : null

  const getLogForDate = (date: Date) =>
    logs?.find(log => isSameDay(new Date(log.date), date))

  // Get the most recent log for the "Copy Previous" feature (#11)
  const mostRecentLog = logs?.length ? logs[0] : null

  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
    setIsDialogOpen(true)
  }

  // Delete log handler (#1)
  const handleDeleteLog = async () => {
    if (isReadOnly || !selectedLog) return
    if (!confirm("Are you sure you want to delete this log? All associated data (materials, labour, equipment, visitors, photos) will be permanently removed.")) return

    setDeleting(true)
    const result = await deleteDailyLog(selectedLog.id, projectId)
    if (result.success) {
      toast.success(result.message)
      setIsDialogOpen(false)
    } else {
      toast.error(result.message)
    }
    setDeleting(false)
  }

  // Delete sub-entry handlers
  const handleDeleteLabour = async (entryId: string) => {
    if (isReadOnly) return
    const result = await deleteLabourEntry(entryId, projectId)
    if (result.success) { toast.success(result.message) } else { toast.error(result.message) }
  }
  const handleDeleteEquipment = async (entryId: string) => {
    if (isReadOnly) return
    const result = await deleteEquipmentEntry(entryId, projectId)
    if (result.success) { toast.success(result.message) } else { toast.error(result.message) }
  }
  const handleDeleteVisitor = async (entryId: string) => {
    if (isReadOnly) return
    const result = await deleteVisitorEntry(entryId, projectId)
    if (result.success) { toast.success(result.message) } else { toast.error(result.message) }
  }

  const handleDeleteDprDocument = async (documentId: string, fileUrl: string) => {
    if (isReadOnly) return
    setDeleting(true)
    const result = await deleteDprDocument(documentId, projectId, fileUrl)
    if (result.success) { toast.success(result.message) } else { toast.error(result.message) }
    setDeleting(false)
  }

  // Weather icons
  const getWeatherIcon = (condition: string | undefined) => {
    switch (condition) {
      case 'heavy_rain': return <CloudLightning className="h-3 w-3 text-red-500" />
      case 'light_rain': return <CloudRain className="h-3 w-3 text-blue-400" />
      case 'cloudy': return <Cloud className="h-3 w-3 text-slate-400" />
      default: return <Sun className="h-3 w-3 text-amber-500" />
    }
  }

  // Weather cell color (#8)
  const getWeatherCellBg = (condition: string | undefined) => {
    switch (condition) {
      case 'heavy_rain': return 'bg-red-50/60'
      case 'light_rain': return 'bg-blue-50/60'
      case 'cloudy': return 'bg-slate-50/60'
      default: return 'bg-amber-50/40'
    }
  }

  return (
    <div className="flex flex-col gap-6">

      {/* Stats Panel (#6) */}
      <LogsStatsPanel logs={logs} currentMonth={currentMonth} />

      {/* Calendar Section */}
      <div className="w-full space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Calendar Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-100 bg-white">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex gap-2 items-center">
              <ExportLogsButton logs={logs} currentMonth={currentMonth} projectId={projectId} />
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="text-indigo-600 border-indigo-200 hover:bg-indigo-50 hidden sm:flex"
              >
                Today
              </Button>
              <Button variant="outline" size="icon" onClick={prevMonth} className="h-9 w-9">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={nextMonth} className="h-9 w-9">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="p-2 sm:p-6">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 mb-2 sm:mb-4">
              {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                <div key={day} className="text-center text-[10px] sm:text-sm font-semibold text-slate-500 uppercase tracking-wide">
                  <span className="hidden md:inline">{day}</span>
                  <span className="md:hidden">{day.slice(0, 2)}</span>
                </div>
              ))}
            </div>

            {/* Days (#8 better previews, #10 mobile responsive) */}
            <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200">
              {calendarDays.map((day) => {
                const isCurrentMonth = isSameMonth(day, currentMonth)
                const log = getLogForDate(day)
                const isTodayDate = isToday(day)
                const isBlocked = isOutsideContract(day)

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => handleDateClick(day)}
                    className={`
                      relative min-h-[60px] sm:min-h-[120px] w-full flex flex-col items-start justify-start p-1.5 sm:p-3 transition-colors
                      ${log ? getWeatherCellBg(log.weather_condition) : 'bg-white'}
                      ${(!isCurrentMonth || isBlocked) ? 'bg-slate-50/50 text-slate-400' : 'text-slate-700'}
                      ${isBlocked && !log ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100/80'}
                    `}
                  >
                    <div className={`
                      text-xs sm:text-sm font-medium h-5 w-5 sm:h-7 sm:w-7 flex items-center justify-center rounded-full mb-0.5 sm:mb-2
                      ${isTodayDate ? 'bg-indigo-600 text-white' : ''}
                    `}>
                      {format(day, 'd')}
                    </div>

                    {log && (
                      <div className="w-full">
                        <div className="flex items-center gap-1 mb-0.5 sm:mb-1">
                          {getWeatherIcon(log.weather_condition)}
                          <span className="text-[8px] sm:text-[10px] uppercase font-bold text-slate-500 truncate hidden sm:inline">
                            {log.weather_condition?.replace('_', ' ')}
                          </span>
                        </div>
                        {/* #8 Show work description preview instead of log ID */}
                        <div className="hidden sm:block px-1.5 py-0.5 bg-white/80 border border-slate-200/60 rounded text-[10px] text-slate-600 truncate w-full text-left leading-tight">
                          {log.work_description?.slice(0, 35) || log.activity_type || 'Log entry'}
                          {(log.work_description?.length || 0) > 35 ? '...' : ''}
                        </div>
                        {/* Mobile: just a dot indicator */}
                        <div className="sm:hidden w-2 h-2 rounded-full bg-indigo-400 mx-auto mt-0.5" />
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
        <DialogContent className="sm:max-w-[800px] max-h-[85vh] overflow-y-auto">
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
            <div className="space-y-5">
              {/* Log header with edit/delete (#1) */}
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {selectedLog.activity_type || 'Daily Log'}
                  </h3>
                  <span className="text-xs text-slate-500">
                    Recorded at {new Date(selectedLog.created_at).toLocaleTimeString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={
                    selectedLog.weather_condition === 'heavy_rain' ? 'bg-red-50 text-red-700 border-red-200' :
                      selectedLog.weather_condition === 'light_rain' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        'bg-white text-slate-600'
                  }>
                    {getWeatherIcon(selectedLog.weather_condition)}
                    <span className="ml-1">{selectedLog.weather_condition?.replace('_', ' ').toUpperCase()}</span>
                  </Badge>
                </div>
              </div>

              {/* Structured metadata (#5) */}
              {(selectedLog.section_chainage || selectedLog.progress_percentage !== null) && (
                <div className="flex flex-wrap gap-3">
                  {selectedLog.section_chainage && (
                    <div className="flex items-center gap-1.5 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border">
                      <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                      {selectedLog.section_chainage}
                    </div>
                  )}
                  {selectedLog.progress_percentage !== null && selectedLog.progress_percentage !== undefined && (
                    <div className="flex items-center gap-1.5 text-sm text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border">
                      <Activity className="h-3.5 w-3.5 text-emerald-400" />
                      Progress: {selectedLog.progress_percentage}%
                    </div>
                  )}
                </div>
              )}

              {/* WORK DESCRIPTION */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-slate-900 border-b pb-1">Work Description</h4>
                <div className="text-slate-700 whitespace-pre-line text-sm leading-relaxed p-3 bg-slate-50 rounded-md">
                  {selectedLog.work_description}
                </div>
              </div>

              {/* MATERIAL USAGE */}
              {selectedLog.daily_material_usage && selectedLog.daily_material_usage.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                    <ArrowDown className="h-4 w-4 text-indigo-500" /> Material Deducted
                  </h4>
                  <div className="bg-slate-50 rounded-lg border border-slate-100 p-1">
                    <ul className="divide-y divide-slate-100">
                      {selectedLog.daily_material_usage.map((usage) => (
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

              {/* LABOUR SECTION (#2) */}
              {selectedLog.daily_labour && selectedLog.daily_labour.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                    <HardHat className="h-4 w-4 text-orange-500" /> Workforce
                  </h4>
                  <div className="bg-orange-50/50 rounded-lg border border-orange-100 p-1">
                    <ul className="divide-y divide-orange-100">
                      {selectedLog.daily_labour.map((entry) => (
                        <li key={entry.id} className="flex justify-between items-center p-2 text-sm">
                          <span className="text-slate-600">{entry.category}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium text-slate-900">{entry.count}</span>
                            {!isReadOnly && (
                              <button
                                onClick={() => handleDeleteLabour(entry.id)}
                                className="text-slate-400 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* EQUIPMENT SECTION (#3) */}
              {selectedLog.daily_equipment && selectedLog.daily_equipment.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                    <Truck className="h-4 w-4 text-emerald-500" /> Equipment
                  </h4>
                  <div className="bg-emerald-50/50 rounded-lg border border-emerald-100 p-1">
                    <ul className="divide-y divide-emerald-100">
                      {selectedLog.daily_equipment.map((entry) => (
                        <li key={entry.id} className="flex justify-between items-center p-2 text-sm">
                          <div>
                            <span className="text-slate-700 font-medium">{entry.equipment_name}</span>
                            {entry.remarks && (
                              <p className="text-[10px] text-slate-500">{entry.remarks}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium text-slate-900">{entry.hours_worked}h</span>
                            {!isReadOnly && (
                              <button
                                onClick={() => handleDeleteEquipment(entry.id)}
                                className="text-slate-400 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* VISITORS SECTION (#4) */}
              {selectedLog.daily_visitors && selectedLog.daily_visitors.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-violet-500" /> Visitors / Inspections
                  </h4>
                  <div className="bg-violet-50/50 rounded-lg border border-violet-100 p-1">
                    <ul className="divide-y divide-violet-100">
                      {selectedLog.daily_visitors.map((entry) => (
                        <li key={entry.id} className="p-2 text-sm">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-slate-700 font-medium">{entry.visitor_name}</span>
                              {entry.designation && (
                                <span className="text-slate-400 text-xs ml-2">({entry.designation})</span>
                              )}
                              {entry.purpose && (
                                <p className="text-[11px] text-slate-500 mt-0.5">Purpose: {entry.purpose}</p>
                              )}
                              {entry.remarks && (
                                <p className="text-[10px] text-slate-400 mt-0.5 italic">{entry.remarks}</p>
                              )}
                            </div>
                            {!isReadOnly && (
                              <button
                                onClick={() => handleDeleteVisitor(entry.id)}
                                className="text-slate-400 hover:text-red-500 transition-colors mt-1"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* WEATHER EVIDENCE GALLERY */}
              {selectedLog.weather_evidence && selectedLog.weather_evidence.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-blue-500" /> Weather Proof
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedLog.weather_evidence.map((evidence) => (
                      <a key={evidence.id} href={evidence.image_url} target="_blank" rel="noopener noreferrer" className="group relative aspect-video rounded overflow-hidden border">
                        <img
                          src={evidence.image_url}
                          alt="Evidence"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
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

              {/* DPR SCANS / DOCUMENTS */}
              {selectedLog.daily_dpr_documents && selectedLog.daily_dpr_documents.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 border-b pb-1 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-teal-500" /> Physical DPR Scans
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedLog.daily_dpr_documents.map((doc) => {
                      const isImage = doc.file_type.startsWith('image/')
                      return (
                        <div key={doc.id} className="group relative rounded-lg border border-slate-200 bg-white overflow-hidden flex flex-col items-center justify-center p-2 shadow-sm hover:border-teal-300 transition-colors">
                          {isImage ? (
                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="relative w-full aspect-square block mb-2 rounded bg-slate-50 border border-slate-100 overflow-hidden">
                              <img src={doc.file_url} alt={doc.file_name} className="w-full h-full object-contain" />
                            </a>
                          ) : (
                            <div className="w-full aspect-square bg-slate-50 mb-2 rounded border border-slate-100 flex items-center justify-center">
                              <FileText className="h-10 w-10 text-slate-400" />
                            </div>
                          )}
                          <div className="w-full text-center truncate px-1">
                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-slate-700 hover:text-teal-600 hover:underline flex items-center justify-center gap-1 mx-auto" title={doc.file_name}>
                              <Download className="h-3 w-3" /> <span className="truncate">{doc.file_name}</span>
                            </a>
                          </div>
                          {!isReadOnly && (
                            <button
                              onClick={() => handleDeleteDprDocument(doc.id, doc.file_url)}
                              disabled={deleting}
                              className="absolute top-1 right-1 p-1.5 bg-white shadow hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-full transition-colors opacity-0 group-hover:opacity-100 z-10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ACTION BUTTONS */}
              {!isReadOnly && (
                <div className="flex flex-wrap gap-2 pt-4 border-t mt-4">
                  <EditLogDialog projectId={projectId} log={selectedLog} />
                  <WeatherUploadDialog projectId={projectId} logId={selectedLog.id} />
                  <DprUploadDialog projectId={projectId} logId={selectedLog.id} />
                  <UseMaterialDialog projectId={projectId} logId={selectedLog.id} inventory={inventory || []} />
                  <LabourDialog projectId={projectId} logId={selectedLog.id} />
                  <EquipmentDialog projectId={projectId} logId={selectedLog.id} />
                  <VisitorDialog projectId={projectId} logId={selectedLog.id} />
                  <div className="flex-1" />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteLog}
                    disabled={deleting}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {deleting ? 'Deleting...' : 'Delete Log'}
                  </Button>
                </div>
              )}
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
                    You haven&apos;t recorded any progress for <br />
                    <span className="font-semibold text-slate-900">{format(selectedDate, 'MMMM do, yyyy')}</span>.
                  </p>
                  {isReadOnly ? (
                    <div className="text-slate-600 bg-slate-100 px-6 py-3 rounded-lg text-sm font-medium border border-slate-200">
                      Project is Locked (Read Only)
                    </div>
                  ) : isAfter(startOfDay(selectedDate), startOfDay(new Date())) ? (
                    <div className="text-amber-600 bg-amber-50 px-6 py-3 rounded-lg text-sm font-medium border border-amber-100">
                      Cannot add logs for future dates
                    </div>
                  ) : (contractStart && isBefore(startOfDay(selectedDate), contractStart)) ? (
                    <div className="text-amber-600 bg-amber-50 px-6 py-3 rounded-lg text-sm font-medium border border-amber-100 text-center">
                      <p>Date is before contract start</p>
                      <p className="text-xs font-normal mt-1 opacity-80">(Contract awarded: {format(contractStart, 'MMM do, yyyy')})</p>
                    </div>
                  ) : (contractEnd && isAfter(startOfDay(selectedDate), contractEnd)) ? (
                    <div className="text-amber-600 bg-amber-50 px-6 py-3 rounded-lg text-sm font-medium border border-amber-100 text-center">
                      <p>Date is after contract completion</p>
                      <p className="text-xs font-normal mt-1 opacity-80">(Contract ended: {format(contractEnd, 'MMM do, yyyy')})</p>
                    </div>
                  ) : (
                    <div className="scale-110">
                      <NewLogDialog
                        projectId={projectId}
                        defaultDate={selectedDate}
                        previousLog={mostRecentLog}
                      />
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
