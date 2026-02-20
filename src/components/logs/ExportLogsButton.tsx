'use client'

import { useState } from 'react'
import { format, isSameMonth } from 'date-fns'
import { Button } from "@/components/ui/button"
import { FileDown, Loader2 } from 'lucide-react'
import type { DailyLog } from '@/types/daily-logs'

interface ExportLogsButtonProps {
    logs: DailyLog[]
    currentMonth: Date
    projectId: string
}

export function ExportLogsButton({ logs, currentMonth, projectId }: ExportLogsButtonProps) {
    const [loading, setLoading] = useState(false)

    const handleExport = () => {
        setLoading(true)

        const monthLogs = logs
            .filter(log => isSameMonth(new Date(log.date), currentMonth))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

        const monthLabel = format(currentMonth, 'MMMM yyyy')

        const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Daily Logs — ${monthLabel}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; padding: 32px; color: #1e293b; font-size: 12px; }
    h1 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
    .subtitle { color: #64748b; margin-bottom: 24px; font-size: 13px; }
    .log-card { border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 16px; page-break-inside: avoid; }
    .log-header { background: #f8fafc; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; border-radius: 8px 8px 0 0; }
    .log-header h3 { font-size: 14px; font-weight: 600; }
    .badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
    .badge-sunny { background: #fef3c7; color: #92400e; }
    .badge-rain { background: #fee2e2; color: #991b1b; }
    .badge-light { background: #dbeafe; color: #1e40af; }
    .badge-cloudy { background: #f1f5f9; color: #475569; }
    .log-body { padding: 12px 16px; }
    .section { margin-bottom: 10px; }
    .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 4px; letter-spacing: 0.5px; }
    .meta-row { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 8px; }
    .meta-item { font-size: 11px; color: #475569; }
    .meta-item strong { color: #1e293b; }
    .desc { white-space: pre-line; line-height: 1.5; background: #f8fafc; padding: 8px 12px; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { text-align: left; padding: 6px 8px; background: #f1f5f9; border-bottom: 1px solid #e2e8f0; font-weight: 600; }
    td { padding: 6px 8px; border-bottom: 1px solid #f1f5f9; }
    .no-logs { text-align: center; padding: 48px; color: #94a3b8; }
    .footer { margin-top: 32px; text-align: center; color: #94a3b8; font-size: 10px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    @media print { body { padding: 16px; } .log-card { break-inside: avoid; } }
  </style>
</head>
<body>
  <h1>Daily Site Logs — ${monthLabel}</h1>
  <p class="subtitle">Project ID: ${projectId} | Generated: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}</p>

  ${monthLogs.length === 0 ? '<div class="no-logs">No logs recorded for this month.</div>' : ''}

  ${monthLogs.map(log => {
            const weatherClass = log.weather_condition === 'heavy_rain' ? 'badge-rain'
                : log.weather_condition === 'light_rain' ? 'badge-light'
                    : log.weather_condition === 'cloudy' ? 'badge-cloudy'
                        : 'badge-sunny'

            return `
    <div class="log-card">
      <div class="log-header">
        <h3>${format(new Date(log.date), 'EEEE, dd MMM yyyy')}</h3>
        <span class="badge ${weatherClass}">${(log.weather_condition || 'sunny').replace('_', ' ')}</span>
      </div>
      <div class="log-body">
        ${log.activity_type || log.section_chainage || log.progress_percentage !== null ? `
        <div class="meta-row">
          ${log.activity_type ? `<div class="meta-item"><strong>Activity:</strong> ${log.activity_type}</div>` : ''}
          ${log.section_chainage ? `<div class="meta-item"><strong>Section:</strong> ${log.section_chainage}</div>` : ''}
          ${log.progress_percentage !== null && log.progress_percentage !== undefined ? `<div class="meta-item"><strong>Progress:</strong> ${log.progress_percentage}%</div>` : ''}
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Work Description</div>
          <div class="desc">${log.work_description || '—'}</div>
        </div>

        ${log.daily_material_usage && log.daily_material_usage.length > 0 ? `
        <div class="section">
          <div class="section-title">Materials Used</div>
          <table>
            <thead><tr><th>Item</th><th>Qty Used</th></tr></thead>
            <tbody>
              ${log.daily_material_usage.map(u => `
                <tr><td>${u.inventory?.item_name || 'Removed'}</td><td>-${u.quantity_used} ${u.inventory?.unit || ''}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${log.daily_labour && log.daily_labour.length > 0 ? `
        <div class="section">
          <div class="section-title">Workforce</div>
          <table>
            <thead><tr><th>Category</th><th>Count</th></tr></thead>
            <tbody>
              ${log.daily_labour.map(l => `
                <tr><td>${l.category}</td><td>${l.count}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${log.daily_equipment && log.daily_equipment.length > 0 ? `
        <div class="section">
          <div class="section-title">Equipment</div>
          <table>
            <thead><tr><th>Equipment</th><th>Hours</th><th>Remarks</th></tr></thead>
            <tbody>
              ${log.daily_equipment.map(e => `
                <tr><td>${e.equipment_name}</td><td>${e.hours_worked}h</td><td>${e.remarks || '—'}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${log.daily_visitors && log.daily_visitors.length > 0 ? `
        <div class="section">
          <div class="section-title">Visitors / Inspections</div>
          <table>
            <thead><tr><th>Name</th><th>Designation</th><th>Purpose</th></tr></thead>
            <tbody>
              ${log.daily_visitors.map(v => `
                <tr><td>${v.visitor_name}</td><td>${v.designation || '—'}</td><td>${v.purpose || '—'}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}
      </div>
    </div>
  `}).join('')}

  <div class="footer">
    BEC-HUB — Daily Logs Report | ${monthLabel}
  </div>
</body>
</html>`

        // Open in new tab for printing
        const printWindow = window.open('', '_blank')
        if (printWindow) {
            printWindow.document.write(html)
            printWindow.document.close()
            // Auto-trigger print dialog after a short delay
            setTimeout(() => {
                printWindow.print()
                setLoading(false)
            }, 500)
        } else {
            // Fallback: download as HTML
            const blob = new Blob([html], { type: 'text/html' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `daily-logs-${format(currentMonth, 'yyyy-MM')}.html`
            a.click()
            URL.revokeObjectURL(url)
            setLoading(false)
        }
    }

    return (
        <Button variant="outline" onClick={handleExport} disabled={loading} className="text-slate-600">
            {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <FileDown className="mr-2 h-4 w-4" />
            )}
            Export Month
        </Button>
    )
}
