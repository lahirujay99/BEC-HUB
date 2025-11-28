import { createClient } from "@/utils/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function ProjectOverviewPage({ 
  params 
}: { 
  // CHANGE 1: Type as Promise
  params: Promise<{ id: string }> 
}) {
  const supabase = await createClient()

  // CHANGE 2: Await it
  const { id } = await params

  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single()

  return (
    <div className="space-y-6">
      
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        
        <Card>
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
             <CardTitle className="text-sm font-medium">Timeline</CardTitle>
           </CardHeader>
           <CardContent>
             <div className="text-2xl font-bold">Day 0</div>
             <p className="text-xs text-muted-foreground">of {project?.duration_days} days</p>
           </CardContent>
        </Card>

        <Card>
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
             <CardTitle className="text-sm font-medium">Pipe Progress</CardTitle>
           </CardHeader>
           <CardContent>
             <div className="text-2xl font-bold">0m</div>
             <p className="text-xs text-muted-foreground">Laid so far</p>
           </CardContent>
        </Card>

      </div>
    </div>
  )
}