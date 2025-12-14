import { createClient } from "@/utils/supabase/server"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Banknote, User } from "lucide-react"

export async function PersonalView({ userId }: { userId: string }) {
  const supabase = await createClient()

  // 1. Fetch My Profile (for Name/Role)
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', userId)
    .single()

  // 2. Fetch MY Advances (RLS will strictly filter this to own records only)
  const { data: advances } = await supabase
    .from('salary_advances')
    .select('*')
    .order('created_at', { ascending: false })

  const totalTaken = advances?.reduce((acc, curr) => acc + Number(curr.amount), 0) || 0

  return (
    <div className="space-y-6">
      
      {/* Welcome Header */}
      <div className="flex items-center gap-4 bg-white p-6 rounded-lg border shadow-sm">
        <div className="bg-indigo-100 p-3 rounded-full">
           <User className="h-8 w-8 text-indigo-600" />
        </div>
        <div>
           <h2 className="text-2xl font-bold text-slate-900">
             {profile?.full_name || "Employee"}
           </h2>
           <Badge variant="outline" className="capitalize text-slate-500 border-slate-300">
             {profile?.role} Account
           </Badge>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-2">
         <Card className="bg-white border-l-4 border-l-indigo-500">
           <CardHeader className="flex flex-row items-center justify-between pb-2">
             <CardTitle className="text-sm font-medium text-slate-500">Total Advances Taken</CardTitle>
             <Banknote className="h-4 w-4 text-indigo-500" />
           </CardHeader>
           <CardContent>
             <div className="text-2xl font-bold text-slate-900">{totalTaken} LKR</div>
           </CardContent>
         </Card>
      </div>

      {/* The History Table */}
      <div>
        <h3 className="mb-4 text-lg font-semibold text-slate-800">My Payment History</h3>
        {advances && advances.length > 0 ? (
          <div className="space-y-3">
            {advances.map((adv) => (
              <div key={adv.id} className="flex items-center justify-between p-4 bg-white rounded-lg border hover:bg-slate-50 transition-colors">
                 <div>
                    <div className="font-bold text-slate-900">{adv.amount} LKR</div>
                    <div className="text-xs text-slate-500">
                      {new Date(adv.created_at).toLocaleDateString(undefined, { 
                        weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' 
                      })}
                    </div>
                    {adv.notes && (
                      <div className="text-xs text-slate-400 mt-1 italic">Note: {adv.notes}</div>
                    )}
                 </div>
                 <div className="text-right">
                   <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                      Approved
                   </Badge>
                 </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 border-2 border-dashed rounded-lg bg-slate-50 text-slate-400">
             No advances recorded.
          </div>
        )}
      </div>

    </div>
  )
}