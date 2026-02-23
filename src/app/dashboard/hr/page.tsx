import { createClient } from "@/utils/supabase/server"
import { AdvanceDialog } from "@/components/hr/AdvanceDialog"
import { CreateUserDialog } from "@/components/hr/CreateUserDialog"

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

export default async function HRPage() {
  const supabase = await createClient()

  // 1. Fetch all Laborers (for the Dropdown)
  const { data: laborers } = await supabase
    .from('profiles')
    .select('*')
    .in('role', ['laborer', 'viewer']) // Editors usually don't get advances, but you can adjust

  // Fetch all projects and filter safely in JS to bypass case-sensitivity issues
  const { data: allProjects } = await supabase
    .from('projects')
    .select('id, name, status')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  const activeProjects = allProjects?.filter(p => {
    const s = p.status?.toLowerCase() || ''
    return s === 'active' || s === 'in_progress'
  }) || []

  // 2. Fetch Recent Advances (Audit Log)
  // We perform a "Join" to get the name of the Employee AND the name of the Approver
  // Note: Supabase JS syntax for joins looks like 'table(column)'
  // But standard way: fetch advances, then match IDs or use foreign tables if mapped.
  // For Simplicity in Phase 7: We just fetch profiles map separately or use a view.
  // Let's do a simple robust fetch:

  const { data: advances } = await supabase
    .from('salary_advances')
    .select(`
      id,
      amount,
      notes,
      created_at,
      user_id,
      approved_by
    `)
    .order('created_at', { ascending: false })
    .limit(20)

  // 3. Enhance Data (Map IDs to Names manually for simplicity & reliability)
  // Fetch ALL profiles to build a lookup map
  const { data: allProfiles } = await supabase.from('profiles').select('id, full_name')
  const nameMap: Record<string, string> = {}
  allProfiles?.forEach(p => { nameMap[p.id] = p.full_name || "Unknown" })

  return (
    <div className="space-y-6">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">HR & Finance</h2>
          <p className="text-slate-500">Employee directory and payment tracking.</p>
        </div>
        <div className="flex items-center gap-3">
          <AdvanceDialog employees={laborers || []} />
          <CreateUserDialog projects={activeProjects} />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Simple Stats */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Laborers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{laborers?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Salary Advances</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Approved By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {advances && advances.length > 0 ? (
                advances.map((adv) => (
                  <TableRow key={adv.id}>
                    <TableCell className="text-slate-500 text-sm">
                      {new Date(adv.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="text-[10px]">
                            {nameMap[adv.user_id]?.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{nameMap[adv.user_id]}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-bold text-slate-700">
                      {adv.amount} LKR
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">{adv.notes}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs bg-slate-50">
                        {nameMap[adv.approved_by]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24 text-slate-400">
                    No records found. Give an advance to see it here.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}