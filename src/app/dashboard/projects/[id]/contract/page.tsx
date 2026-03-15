import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getProjectBOQAction } from "@/lib/actions/boq-queries"
import { BOQTreeGrid } from "@/components/contract/boq-tree-grid"
import { getProjectVariationsAction } from "@/lib/actions/variations"
import { VariationList } from "@/components/contract/variation-list"
import { getProjectIpcsAction } from "@/lib/actions/ipc-billing"
import { IpcList } from "@/components/contract/ipc-list"
import { ProjectFinancialDashboard } from "@/components/contract/project-financial-dashboard"
import { EditFinancialSettingsModal } from "@/components/contract/edit-financials-modal"
import { getProjectTimeExtensionsAction } from "@/lib/actions/time-extensions"
import { EotRequestModal } from "@/components/contract/eot-request-modal"
import { EotList } from "@/components/contract/eot-list"
import {
    FileText,
    Calendar,
    Banknote,
    Building2,
    MapPin,
    Clock,
    AlertTriangle,
    CheckCircle2
} from "lucide-react"
import { format, parseISO, differenceInDays } from "date-fns"

// Format currency
const formatLKR = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
        style: 'currency',
        currency: 'LKR',
        maximumFractionDigits: 0
    }).format(amount)
}

export default async function ContractDataPage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>
    searchParams: Promise<{ tab?: string }>
}) {
    const supabase = await createClient()
    const { id } = await params
    const search = await searchParams
    const activeTab = search?.tab || 'data'

    const { data: { user } } = await supabase.auth.getUser()
    let userRole = 'laborer'
    let currentUserId = user?.id
    if (user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (profile) userRole = profile.role
    }

    // Fetch project with all contract fields
    const { data: project } = await supabase
        .from('projects')
        .select(`
      *,
      contract_no,
      name,
      parent_scheme_name,
      client_division,
      approving_authority,
      location,
      award_date,
      duration_days,
      end_date_target,
      original_completion_date,
      revised_completion_date,
      contract_value,
      contingency_rate,
      has_vat,
      vat_rate,
      retention_rate_per_ipc,
      retention_ceiling_pct,
      variation_notes
    `)
        .eq('id', id)
        .single()

    if (!project) {
        notFound()
    }

    // Calculate extension days if revised date differs from original
    const hasExtension = project.original_completion_date &&
        project.revised_completion_date &&
        project.original_completion_date !== project.revised_completion_date

    const extensionDays = hasExtension
        ? differenceInDays(
            parseISO(project.revised_completion_date),
            parseISO(project.original_completion_date)
        )
        : 0

    // Calculate financial details
    const baseValue = Number(project.contract_value) || 0
    const contingencyRate = Number(project.contingency_rate) || 10
    const contingencyAmount = baseValue * (contingencyRate / 100)
    
    // Configurable parameters with fallbacks
    const vatRate = project.has_vat ? (Number(project.vat_rate) || 18) : 0 
    const vatAmount = project.has_vat ? baseValue * (vatRate / 100) : 0
    const totalValue = baseValue + contingencyAmount + vatAmount
    
    const retPerIpc = Number(project.retention_rate_per_ipc) || 10
    const retCeiling = Number(project.retention_ceiling_pct) || 5

    // Fetch BOQ Data for the BOQ Tab
    const boqResponse = await getProjectBOQAction(id)
    const boqData = boqResponse.data || []

    // Fetch Variations for the Variations Tab
    const variationsResponse = await getProjectVariationsAction(id)
    const variationsData = variationsResponse.data || []

    // Fetch IPCs for the Payment Certificates Tab
    const ipcsResponse = await getProjectIpcsAction(id)
    const ipcsData = ipcsResponse.data || []

    // Fetch Time Extensions
    const eotResponse = await getProjectTimeExtensionsAction(id)
    const eotData = eotResponse.data || []

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Contract Billing Engine</h2>
                    <p className="text-sm text-slate-500 mt-1">Manage project contract data and bill of quantities</p>
                </div>
            </div>

            <Tabs defaultValue={activeTab} className="w-full">
                <TabsList className="mb-6 border-b border-slate-200 w-full justify-start rounded-none bg-transparent p-0 h-auto">
                    <TabsTrigger
                        value="data"
                        className="data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 rounded-none bg-transparent shadow-none px-4 py-2 font-medium"
                    >
                        Contract Overview
                    </TabsTrigger>
                    <TabsTrigger
                        value="boq"
                        className="data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 rounded-none bg-transparent shadow-none px-4 py-2 font-medium"
                    >
                        Bill of Quantities
                    </TabsTrigger>
                    <TabsTrigger
                        value="variations"
                        className="data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 rounded-none bg-transparent shadow-none px-4 py-2 font-medium"
                    >
                        Variation Ledger
                    </TabsTrigger>
                    <TabsTrigger
                        value="ipcs"
                        className="data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 rounded-none bg-transparent shadow-none px-4 py-2 font-medium"
                    >
                        Payment Certificates
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="data" className="space-y-6 mt-0">
                    {/* Cards Grid */}
                    <div className="grid gap-6 md:grid-cols-2">

                        {/* Identity Card */}
                        <Card className="border-slate-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-semibold text-slate-700 flex items-center gap-2">
                                    <div className="p-2 rounded-lg bg-indigo-50">
                                        <FileText className="h-4 w-4 text-indigo-600" />
                                    </div>
                                    Contract Identity
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-3">
                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500">Contract No.</span>
                                        <span className="text-sm font-mono font-semibold text-slate-900 text-right">
                                            {project.contract_no}
                                        </span>
                                    </div>

                                    {project.parent_scheme_name && (
                                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                            <span className="text-sm text-slate-500">Parent Scheme</span>
                                            <span className="text-sm font-medium text-slate-700 text-right max-w-[60%]">
                                                {project.parent_scheme_name}
                                            </span>
                                        </div>
                                    )}

                                    {project.client_division && (
                                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                            <span className="text-sm text-slate-500 flex items-center gap-1">
                                                <Building2 className="h-3.5 w-3.5" />
                                                Client Division
                                            </span>
                                            <span className="text-sm font-medium text-slate-700">
                                                {project.client_division}
                                            </span>
                                        </div>
                                    )}

                                    {project.approving_authority && (
                                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                            <span className="text-sm text-slate-500">Approving Authority</span>
                                            <Badge variant="secondary" className="font-semibold">
                                                {project.approving_authority}
                                            </Badge>
                                        </div>
                                    )}

                                    {project.location && (
                                        <div className="flex justify-between items-start">
                                            <span className="text-sm text-slate-500 flex items-center gap-1">
                                                <MapPin className="h-3.5 w-3.5" />
                                                Location
                                            </span>
                                            <span className="text-sm font-medium text-slate-700">
                                                {project.location}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Timeline Card */}
                        <Card className="border-slate-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-semibold text-slate-700 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 rounded-lg bg-amber-50">
                                            <Calendar className="h-4 w-4 text-amber-600" />
                                        </div>
                                        Timeline
                                    </div>
                                    <EotRequestModal projectId={id} />
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-3">
                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500">Award Date</span>
                                        <span className="text-sm font-semibold text-slate-900">
                                            {project.award_date
                                                ? format(parseISO(project.award_date), 'MMM dd, yyyy')
                                                : '—'
                                            }
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500 flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5" />
                                            Duration
                                        </span>
                                        <span className="text-sm font-medium text-slate-700">
                                            {project.duration_days} days
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500">Original Target</span>
                                        <span className="text-sm font-medium text-slate-700">
                                            {project.original_completion_date
                                                ? format(parseISO(project.original_completion_date), 'MMM dd, yyyy')
                                                : project.end_date_target
                                                    ? format(parseISO(project.end_date_target), 'MMM dd, yyyy')
                                                    : '—'
                                            }
                                        </span>
                                    </div>

                                    {hasExtension && (
                                        <div className="flex justify-between items-start bg-amber-50 p-3 rounded-lg -mx-1">
                                            <span className="text-sm text-amber-700 flex items-center gap-1 font-medium">
                                                <AlertTriangle className="h-3.5 w-3.5" />
                                                Revised Target
                                            </span>
                                            <div className="text-right">
                                                <span className="text-sm font-semibold text-amber-800">
                                                    {format(parseISO(project.revised_completion_date), 'MMM dd, yyyy')}
                                                </span>
                                                <Badge className="ml-2 bg-amber-200 text-amber-800 hover:bg-amber-200">
                                                    +{extensionDays} days
                                                </Badge>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Financials Card */}
                        <Card className="border-slate-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-semibold text-slate-700 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 rounded-lg bg-emerald-50">
                                            <Banknote className="h-4 w-4 text-emerald-600" />
                                        </div>
                                        Financials
                                    </div>
                                    <EditFinancialSettingsModal 
                                        projectId={id}
                                        currentVatRate={vatRate}
                                        currentRetentionRate={retPerIpc}
                                        currentRetentionCeiling={retCeiling}
                                    />
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-3">
                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500">Base Contract Sum</span>
                                        <span className="text-sm font-semibold text-slate-900">
                                            {formatLKR(baseValue)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500">Contingency ({contingencyRate}%)</span>
                                        <span className="text-sm font-medium text-slate-700">
                                            {formatLKR(contingencyAmount)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                        <span className="text-sm text-slate-500">VAT Status</span>
                                        <div className="flex items-center gap-2">
                                            {project.has_vat ? (
                                                <>
                                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                                    <span className="text-sm font-medium text-emerald-600">
                                                        Subject to VAT ({vatRate}%)
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-sm font-medium text-slate-500">Not Applicable</span>
                                            )}
                                        </div>
                                    </div>

                                    {project.has_vat && (
                                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                            <span className="text-sm text-slate-500">VAT Amount</span>
                                            <span className="text-sm font-medium text-slate-700">
                                                {formatLKR(vatAmount)}
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-start pt-2 bg-emerald-50 p-3 rounded-lg -mx-1">
                                        <span className="text-sm font-semibold text-emerald-800">Total Contract Value</span>
                                        <span className="text-base font-bold text-emerald-700">
                                            {formatLKR(totalValue)}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Variation Notes Card */}
                        <Card className="border-slate-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-semibold text-slate-700 flex items-center gap-2">
                                    <div className="p-2 rounded-lg bg-purple-50">
                                        <FileText className="h-4 w-4 text-purple-600" />
                                    </div>
                                    Variation / Justification Notes
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {project.variation_notes ? (
                                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                                            {project.variation_notes}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-4 text-center text-slate-400">
                                        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                        <p className="text-sm">No variation notes recorded</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                    </div>

                    {/* Time Extension Ledger */}
                    {eotData.length > 0 && (
                        <EotList extensions={eotData} projectId={id} userRole={userRole} currentUserId={currentUserId} />
                    )}

                    {/* Financial Dashboard Section */}
                    <div className="mt-6">
                        <ProjectFinancialDashboard totalContractValue={totalValue} ipcs={ipcsData} />
                    </div>

                    {/* Project Scope Section */}
                    <Card className="border-slate-200">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base font-semibold text-slate-700">
                                Project Scope / Description
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm md:text-base text-slate-700 leading-relaxed font-semibold md:font-normal">
                                {project.name}
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="boq" className="mt-0">
                    <BOQTreeGrid data={boqData} projectId={id} />
                </TabsContent>

                <TabsContent value="variations" className="mt-0">
                    <VariationList 
                        variations={variationsData} 
                        boqNodes={boqData} 
                        projectId={id} 
                        userRole={userRole}
                        currentUserId={currentUserId}
                    />
                </TabsContent>

                <TabsContent value="ipcs" className="mt-0">
                    <IpcList 
                        ipcs={ipcsData} 
                        projectId={id}
                        totalContractValue={totalValue}
                        vatRatePct={vatRate}
                        retentionRatePerIpc={retPerIpc}
                        retentionCeilingPct={retCeiling}
                        userRole={userRole}
                    />
                </TabsContent>
            </Tabs>
        </div>
    )
}
