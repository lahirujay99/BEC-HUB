import { createClient } from "@/utils/supabase/server"
import { NewLogDialog } from "@/components/logs/NewLogDialog"
import { UseMaterialDialog } from "@/components/logs/UseMaterialDialog"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, ArrowDown } from "lucide-react"

export default async function DailyLogsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  // 1. Fetch available inventory
  const { data: inventory } = await supabase
    .from('inventory')
    .select('id, item_name, quantity_in_stock, unit')
    .eq('project_id', id)

  // 2. Fetch Logs WITH usage history
  const { data: logs } = await supabase
    .from('daily_logs')
    .select(`
      *,
      daily_material_usage (
        id,
        quantity_used,
        inventory ( item_name, unit )
      )
    `)
    .eq('project_id', id)
    .order('date', { ascending: false })

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-slate-900">Daily Logs</h2>
           <p className="text-slate-500">Record site progress and deduct materials.</p>
        </div>
        <NewLogDialog projectId={id} />
      </div>

      <div className="grid gap-4">
        {logs?.map((log) => (
          <Card key={log.id} className="border-l-4 border-l-slate-400">
            <CardHeader className="pb-2">
               <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                     <CalendarDays className="h-5 w-5 text-indigo-600" />
                     <CardTitle className="text-lg">
                        {new Date(log.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                     </CardTitle>
                  </div>
                  <Badge variant="outline" className={
                      log.weather_condition === 'heavy_rain' ? 'bg-red-50 text-red-700 border-red-200' : 
                      'bg-slate-50 text-slate-600'
                  }>
                    {log.weather_condition?.replace('_', ' ').toUpperCase()}
                  </Badge>
               </div>
            </CardHeader>
            <CardContent>
               <p className="text-slate-700 whitespace-pre-line mb-4">{log.work_description}</p>
               
               {log.daily_material_usage && log.daily_material_usage.length > 0 && (
                 <div className="bg-slate-100 rounded p-3 text-sm">
                    <p className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
                       <ArrowDown className="h-3 w-3" /> Material Deducted:
                    </p>
                    <ul className="space-y-1">
                      {log.daily_material_usage.map((usage: any) => (
                        <li key={usage.id} className="flex justify-between border-b border-slate-200 last:border-0 pb-1">
                          <span>{usage.inventory?.item_name || 'Unknown Item'}</span>
                          <span className="font-mono text-slate-900">
                             -{usage.quantity_used} {usage.inventory?.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                 </div>
               )}
            </CardContent>
            
            <CardFooter className="pt-0 flex justify-end">
               <UseMaterialDialog 
                  projectId={id} 
                  logId={log.id} 
                  inventory={inventory || []} 
               />
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}