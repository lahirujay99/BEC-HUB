import { createClient } from "@/utils/supabase/server"
import { HRQuickActions } from "@/components/hr/HRQuickActions"

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EmployeeDirectory } from "@/components/hr/EmployeeDirectory"
import { PaymentHistory } from "@/components/hr/PaymentHistory"
import { AdvancesList } from "@/components/hr/AdvancesList"
import { AttendanceSheet } from "@/components/hr/AttendanceSheet"
import { AttendanceSummaryCards } from "@/components/hr/AttendanceSummaryCards"
import { LeaveApprovalList } from "@/components/hr/LeaveApprovalList"

export default async function HRPage() {
  const supabase = await createClient()

  // 1. Fetch all Laborers (for the Dropdown)
  const { data: laborers } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'laborer') // Editors usually don't get advances, but you can adjust

  const { data: authData } = await supabase.auth.getUser()
  const userId = authData.user?.id

  const { data: currentProfile } = await supabase.from('profiles').select('role').eq('id', userId).single()
  const currentUserRole = currentProfile?.role || 'laborer'
  const isExecutive = currentUserRole === 'executive'

  // Fetch Editor's Assignments to Scope Data
  let myProjectIds: string[] = []
  let allowedEmployeeIds: string[] | null = null

  if (currentUserRole === 'editor' && userId) {
      const { data: myAssignments } = await supabase
          .from('employee_project_assignments')
          .select('project_id')
          .eq('employee_id', userId)
          .eq('is_active', true)
      
      myProjectIds = myAssignments?.map(a => a.project_id) || []

      if (myProjectIds.length > 0) {
          const { data: empAssignments } = await supabase
              .from('employee_project_assignments')
              .select('employee_id')
              .in('project_id', myProjectIds)
              .eq('is_active', true)
          allowedEmployeeIds = empAssignments?.map(a => a.employee_id) || []
          allowedEmployeeIds.push(userId)
      } else {
          allowedEmployeeIds = [userId]
      }
  }

  let projectsQuery = supabase.from('projects').select('id, name, status').is('deleted_at', null)
  if (currentUserRole === 'editor') {
      if (myProjectIds.length > 0) {
          projectsQuery = projectsQuery.in('id', myProjectIds)
      } else {
          projectsQuery = projectsQuery.eq('id', '00000000-0000-0000-0000-000000000000')
      }
  }
  const { data: allProjects } = await projectsQuery

  // Use JS filter to avoid PostgreSQL enum case sensitivity issues
  const activeProjects = allProjects?.filter((p: any) => {
    const s = p.status?.toLowerCase() || '';
    return s === 'active' || s === 'in_progress';
  }) || [];

  const { data: departments } = await supabase
    .from('departments')
    .select('id, name')
    .eq('is_active', true)
    .order('name');

  const { data: designations } = await supabase
    .from('designations')
    .select('id, title')
    .eq('is_active', true)
    .order('sort_order');

  // 2. Fetch Recent Advances (Audit Log)
  // We perform a "Join" to get the name of the Employee AND the name of the Approver
  // Note: Supabase JS syntax for joins looks like 'table(column)'
  // But standard way: fetch advances, then match IDs or use foreign tables if mapped.
  // For Simplicity in Phase 7: We just fetch profiles map separately or use a view.
  // Let's do a simple robust fetch:

  const { data: advancesResult } = await supabase
    .from('salary_advances')
    .select('*, profile:profiles!salary_advances_user_id_fkey(full_name, role), approver:profiles!salary_advances_approved_by_fkey(full_name)')
    .order('created_at', { ascending: false })
    .limit(5)

  const { data: leaveTypes } = await supabase
    .from('leave_types')
    .select('*')
    .eq('is_active', true)

  // 3. Enhance Data (Map IDs to Names manually for simplicity & reliability)
  // Fetch ALL profiles to build a lookup map
  const { data: allProfilesCount } = await supabase
    .from('profiles')
    .select('id', { count: 'exact' })
    .eq('is_active', true)

  const { data: allDepartmentsCount } = await supabase
    .from('departments')
    .select('id', { count: 'exact' })
    .eq('is_active', true)

  let profilesQuery = supabase.from('profiles').select('id, full_name, email, role')
  if (allowedEmployeeIds) {
      profilesQuery = profilesQuery.in('id', allowedEmployeeIds)
  }
  const { data: allProfiles } = await profilesQuery
  
  const nameMap: Record<string, string> = {}
  allProfiles?.forEach((p: { id: string, full_name: string | null }) => { nameMap[p.id] = p.full_name || "Unknown" })

  return (
    <div className="space-y-6">

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">HR & Finance</h2>
          <p className="text-sm text-slate-500">Employee directory and payment tracking.</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto [&>button]:w-full">
          <HRQuickActions
            allProfiles={allProfiles || []}
            activeProjects={activeProjects || []}
            isExecutive={isExecutive}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-[#1B3A6B] rounded-xl shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Total Active Employees</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">{allProfilesCount?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#2D8B5F] rounded-xl shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Active Departments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">{allDepartmentsCount?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#5B8CC9] rounded-xl shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Active Projects</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">{activeProjects?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#E85D2C] rounded-xl shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Recent Advances</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">{advancesResult?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="directory" className="space-y-6">
        <TabsList className="bg-slate-100/50 p-1 border border-slate-200 w-full justify-start overflow-x-auto no-scrollbar">
          <TabsTrigger value="directory" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Employee Directory</TabsTrigger>
          <TabsTrigger value="advances" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Salary Advances</TabsTrigger>
          <TabsTrigger value="attendance" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Attendance</TabsTrigger>
          <TabsTrigger value="leave" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Leave Requests</TabsTrigger>
          <TabsTrigger value="payments" className="px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="directory" className="m-0 focus-visible:outline-none focus-visible:ring-0">
          <EmployeeDirectory departments={departments || []} isExecutive={isExecutive} />
        </TabsContent>

        <TabsContent value="advances" className="m-0 focus-visible:outline-none focus-visible:ring-0">
          <AdvancesList projects={activeProjects || []} employees={allProfiles || []} isExecutive={isExecutive} />
        </TabsContent>

        <TabsContent value="attendance" className="m-0 focus-visible:outline-none focus-visible:ring-0">
          <AttendanceSummaryCards />
          <AttendanceSheet
            projects={activeProjects || []}
            departments={departments || []}
            isExecutive={isExecutive}
          />
        </TabsContent>

        <TabsContent value="leave" className="m-0 focus-visible:outline-none focus-visible:ring-0">
          <LeaveApprovalList
            employees={allProfiles || []}
            leaveTypes={leaveTypes || []}
            isExecutive={isExecutive}
          />
        </TabsContent>

        <TabsContent value="payments" className="m-0 focus-visible:outline-none focus-visible:ring-0">
          <PaymentHistory
            projects={activeProjects || []}
            employees={allProfiles || []}
            isExecutive={isExecutive}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}