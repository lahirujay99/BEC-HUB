import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
         <h2 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h2>
         <p className="text-slate-500">Operational overview and recent activities.</p>
      </div>
      
      {/* Dummy Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="border-l-4 border-l-indigo-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Active Contracts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-700">--</div>
            <p className="text-xs text-slate-400">Loading from DB...</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}