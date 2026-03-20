import { createClient } from "@/utils/supabase/server"
import { requireSuperAdmin } from "@/lib/auth-check"
import { Users, Settings as SettingsIcon, ShieldAlert } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// We will build this new component shortly
import { UserManagementTable } from "@/components/settings/UserManagementTable"
import { DepartmentManagement } from "@/components/settings/DepartmentManagement"
import { DesignationManagement } from "@/components/settings/DesignationManagement"
import { LeaveTypeManagement } from "@/components/settings/LeaveTypeManagement"
import { AuditLogViewer } from "@/components/settings/AuditLogViewer"

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
    const supabase = await createClient()

    // STRICT SECURITY GATE: Only Editors allowed!
    await requireSuperAdmin()

    // Fetch all profiles from auth linked table
    const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) {
        console.error("Error fetching profiles:", error)
        return <div className="p-8 text-red-500">Error loading system users.</div>
    }

    // Fetch all non-deleted projects and filter by status in JS to avoid case-sensitivity issues
    const { data: allProjects } = await supabase
        .from('projects')
        .select('id, name, status')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })

    const projects = allProjects?.filter(p => {
        const s = p.status?.toLowerCase() || '';
        return s === 'active' || s === 'in_progress';
    }) || []

    const { data: departments } = await supabase
        .from('departments')
        .select('*')
        .order('name');

    const { data: designations } = await supabase
        .from('designations')
        .select('*')
        .order('sort_order');

    const { data: leaveTypes } = await supabase
        .from('leave_types')
        .select('*')
        .order('name');

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header Section */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-slate-900 shadow-lg shrink-0">
                        <SettingsIcon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900">System Settings</h1>
                        <p className="text-sm text-slate-500 mt-1">Manage global configuration, user accounts, and security access.</p>
                    </div>
                </div>
            </div>

            {/* Editor Warning Banner */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3 items-start">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                    <h4 className="text-sm font-bold text-amber-900">Administrative Zone</h4>
                    <p className="text-sm text-amber-700 mt-1">
                        You are viewing this page because you hold a <strong>Super Admin</strong> role. Actions taken here immediately affect all users system-wide. Proceed with caution when deleting accounts or modifying roles.
                    </p>
                </div>
            </div>

            <Tabs defaultValue="users" className="space-y-6">
                <TabsList className="bg-slate-100/50 p-1 border border-slate-200 w-full overflow-x-auto justify-start no-scrollbar h-auto">
                    <TabsTrigger value="users" className="px-6 py-2.5 md:py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm whitespace-nowrap">Users</TabsTrigger>
                    <TabsTrigger value="departments" className="px-6 py-2.5 md:py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm whitespace-nowrap">Departments</TabsTrigger>
                    <TabsTrigger value="designations" className="px-6 py-2.5 md:py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm whitespace-nowrap">Designations</TabsTrigger>
                    <TabsTrigger value="leave-types" className="px-6 py-2.5 md:py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm whitespace-nowrap">Leave Types</TabsTrigger>
                    <TabsTrigger value="audit-log" className="px-6 py-2.5 md:py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm whitespace-nowrap">Audit Log</TabsTrigger>
                </TabsList>

                <TabsContent value="users" className="m-0 focus-visible:outline-none focus-visible:ring-0">
                    <section className="glass-card-solid rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="border-b border-slate-100 bg-white px-6 py-5 flex items-center gap-3">
                            <div className="p-2 bg-indigo-50 rounded-lg">
                                <Users className="h-5 w-5 text-indigo-600" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-slate-800">User Management</h2>
                                <p className="text-sm text-slate-500">Create, edit, and revoke operational access.</p>
                            </div>
                        </div>
                        <div className="p-6 bg-gray-50/50">
                            <UserManagementTable
                                users={profiles || []}
                                activeProjects={projects || []}
                                departments={departments || []}
                                designations={designations || []}
                            />
                        </div>
                    </section>
                </TabsContent>

                <TabsContent value="departments" className="m-0 focus-visible:outline-none focus-visible:ring-0">
                    <DepartmentManagement departments={departments || []} />
                </TabsContent>

                <TabsContent value="designations" className="m-0 focus-visible:outline-none focus-visible:ring-0">
                    <DesignationManagement designations={designations || []} />
                </TabsContent>

                <TabsContent value="leave-types" className="m-0 focus-visible:outline-none focus-visible:ring-0">
                    <LeaveTypeManagement leaveTypes={leaveTypes || []} />
                </TabsContent>

                <TabsContent value="audit-log" className="m-0 focus-visible:outline-none focus-visible:ring-0">
                    <AuditLogViewer />
                </TabsContent>
            </Tabs>
        </div>
    )
}
