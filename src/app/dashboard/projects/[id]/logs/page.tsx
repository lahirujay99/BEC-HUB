import { createClient } from "@/utils/supabase/server"
import { NewLogDialog } from "@/components/logs/NewLogDialog"
import { UseMaterialDialog } from "@/components/logs/UseMaterialDialog"
import { WeatherUploadDialog } from "@/components/logs/WeatherUploadDialog"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, ArrowDown, ImageIcon } from "lucide-react"
import Image from "next/image"

export default async function DailyLogsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: inventory } = await supabase
    .from('inventory')
    .select('id, item_name, quantity_in_stock, unit')
    .eq('project_id', id)

  // FETCH: Logs + Usage + Weather Evidence
  const { data: logs } = await supabase
    .from('daily_logs')
    .select(`
      *,
      daily_material_usage (
        id,
        quantity_used,
        inventory ( item_name, unit )
      ),
      weather_evidence (
        id,
        image_url,
        notes
      )
    `)
    .eq('project_id', id)
    .order('date', { ascending: false })

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-slate-900">Daily Logs</h2>
           <p className="text-slate-500">Record site progress, materials, and weather impacts.</p>
        </div>
        <NewLogDialog projectId={id} />
      </div>

      <div className="grid gap-6">
        {logs?.map((log) => (
          <Card key={log.id} className="border-l-4 border-l-slate-400 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50/50 pb-3">
               <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                     <div className="bg-white p-2 rounded border">
                       <CalendarDays className="h-5 w-5 text-indigo-600" />
                     </div>
                     <div>
                       <CardTitle className="text-lg text-slate-900">
                          {new Date(log.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                       </CardTitle>
                       <p className="text-xs text-slate-500 font-mono mt-0.5">LOG ID: {log.id.slice(0, 8)}</p>
                     </div>
                  </div>
                  <Badge variant="outline" className={
                      log.weather_condition === 'heavy_rain' ? 'bg-red-50 text-red-700 border-red-200 px-3 py-1' : 
                      'bg-white text-slate-600'
                  }>
                    {log.weather_condition?.replace('_', ' ').toUpperCase()}
                  </Badge>
               </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
               {/* 1. WORK DESCRIPTION */}
               <div className="text-slate-700 whitespace-pre-line text-sm leading-relaxed">
                 {log.work_description}
               </div>
               
               {/* 2. MATERIAL USAGE SECTION */}
               {log.daily_material_usage && log.daily_material_usage.length > 0 && (
                 <div className="bg-slate-50 rounded-lg border border-slate-100 p-3 text-sm">
                    <p className="font-semibold text-slate-700 mb-2 flex items-center gap-2 text-xs uppercase tracking-wide">
                       <ArrowDown className="h-3 w-3 text-indigo-500" /> Material Deducted
                    </p>
                    <ul className="space-y-1">
                      {log.daily_material_usage.map((usage: any) => (
                        <li key={usage.id} className="flex justify-between border-b border-slate-200 last:border-0 pb-1">
                          <span className="text-slate-600">{usage.inventory?.item_name || 'Item Removed'}</span>
                          <span className="font-mono font-medium text-slate-900">
                             -{usage.quantity_used} <span className="text-xs text-slate-400">{usage.inventory?.unit}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                 </div>
               )}

               {/* 3. WEATHER EVIDENCE GALLERY */}
               {log.weather_evidence && log.weather_evidence.length > 0 && (
                  <div className="space-y-2">
                     <p className="font-semibold text-slate-700 text-xs uppercase tracking-wide flex items-center gap-2">
                       <ImageIcon className="h-3 w-3 text-blue-500" /> Weather Proof
                     </p>
                     <div className="flex gap-3 overflow-x-auto pb-2">
                        {log.weather_evidence.map((evidence: any) => (
                           <a key={evidence.id} href={evidence.image_url} target="_blank" rel="noopener noreferrer" className="group relative block w-32 h-24 flex-shrink-0 rounded overflow-hidden border">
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
            </CardContent>
            
            <CardFooter className="bg-slate-50/50 py-2 px-4 flex justify-end gap-2 border-t">
               {/* Only show Add Photo button if the weather implies it, or generally available */}
               <WeatherUploadDialog projectId={id} logId={log.id} />
               <UseMaterialDialog projectId={id} logId={log.id} inventory={inventory || []} />
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}