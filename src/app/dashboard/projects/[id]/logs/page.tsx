import { createClient } from "@/utils/supabase/server"
import { NewLogDialog } from "@/components/logs/NewLogDialog"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, Sun, CloudRain } from "lucide-react"

export default async function DailyLogsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch Logs
  const { data: logs } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('project_id', id)
    .order('date', { ascending: false })

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-slate-900">Daily Logs</h2>
           <p className="text-slate-500">Record site progress and weather.</p>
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
                      log.weather_condition === 'sunny' ? 'bg-amber-50 text-amber-700 border-amber-200' : 
                      'bg-slate-50'
                  }>
                    {log.weather_condition.replace('_', ' ').toUpperCase()}
                  </Badge>
               </div>
            </CardHeader>
            <CardContent>
               <p className="text-slate-700 whitespace-pre-line">{log.work_description}</p>
               
               {/* Note: In next step we will add the "Material Usage" button inside here */}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}