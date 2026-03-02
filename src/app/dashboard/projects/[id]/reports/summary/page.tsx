import { notFound } from "next/navigation"
import { createClient } from "@/utils/supabase/server"
import { getMonthlyProgressReport, getMonthlyInventoryReport, getMonthlyFinancialSummary } from "../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, PieChart, Wallet, CalendarDays, Zap, TrendingUp, Presentation, Hammer } from "lucide-react"
import Link from "next/link"
import { format, parse } from "date-fns"
import { PrintButton } from "../components/PrintButton"

const formatLKR = (amount: number) => {
    if (!amount) return '-'
    return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default async function MonthlyExecutiveSummaryPage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>
    searchParams: Promise<{ month?: string, year?: string }>
}) {
    const { id } = await params
    const { month, year } = await searchParams

    if (!month || !year) {
        return (
            <div className="p-8 text-center text-slate-500">
                Missing month or year parameters.
                <Button asChild variant="link"><Link href={`/dashboard/projects/${id}/reports`}>Go back</Link></Button>
            </div>
        )
    }

    const supabase = await createClient()
    const { data: project } = await supabase.from('projects').select('*').eq('id', id).single()

    if (!project) notFound()

    // Fetch all reports to aggregate data for the executive summary
    const [progress, materials, financials] = await Promise.all([
        getMonthlyProgressReport(id, year, month),
        getMonthlyInventoryReport(id, year, month),
        getMonthlyFinancialSummary(id, year, month)
    ])

    const monthDate = parse(`${year}-${month.padStart(2, '0')}-01`, 'yyyy-MM-dd', new Date())
    const monthName = format(monthDate, 'MMMM yyyy')

    const totalManDays = progress.labourSummary?.reduce((sum, item) => sum + item.totalManDays, 0) || 0
    const topActivities = progress.activitySummary?.slice(0, 4) || []

    return (
        <div className="space-y-6 pb-20 print:p-0 print:space-y-4 max-w-5xl mx-auto">
            {/* Action Header */}
            <div className="flex items-center justify-between print:hidden">
                <Button variant="ghost" size="sm" asChild>
                    <Link href={`/dashboard/projects/${id}/reports`} className="flex items-center gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Back to Reports
                    </Link>
                </Button>
                <PrintButton />
            </div>

            {/* Formal Header Block for Print/Executive View */}
            <div className="border-b-4 border-slate-900 pb-6 mb-8 flex items-end justify-between">
                <div>
                    <div className="flex items-center gap-3 text-indigo-600 mb-2 print:text-slate-800">
                        <Presentation className="h-8 w-8" />
                        <h1 className="text-3xl font-bold tracking-tight uppercase">Executive Summary</h1>
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mt-2">{project.name}</h2>
                    <div className="flex items-center gap-4 text-sm text-slate-500 font-mono mt-2">
                        <span>Contract No: {project.contract_no}</span>
                        <span>•</span>
                        <span>Client: {project.client_division || 'N/A'}</span>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-sm text-slate-500 font-mono uppercase tracking-widest mb-1">Reporting Period</div>
                    <div className="text-2xl font-bold bg-slate-900 text-white px-4 py-2 rounded-md print:bg-transparent print:text-black print:border-2 print:border-black print:px-2">
                        {monthName}
                    </div>
                </div>
            </div>

            {/* Main KPI Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 print:gap-4">
                <Card className="border-t-4 border-t-indigo-500 shadow-sm print:border-t-2 print:border-black">
                    <CardContent className="p-5">
                        <div className="text-sm font-medium text-slate-500 mb-1">Total Pipe Laid</div>
                        <div className="text-3xl font-bold text-slate-900">{progress.totalPipeLaidMeters?.toLocaleString(undefined, { maximumFractionDigits: 1 }) || 0}m</div>
                        <p className="text-xs text-slate-400 mt-1">Calculated from {progress.workingDays || 0} working days</p>
                    </CardContent>
                </Card>

                <Card className="border-t-4 border-t-emerald-500 shadow-sm print:border-t-2 print:border-black">
                    <CardContent className="p-5">
                        <div className="text-sm font-medium text-slate-500 mb-1">Value Consumed</div>
                        <div className="text-2xl font-bold text-emerald-700">{formatLKR(materials.totalConsumedValue)}</div>
                        <p className="text-xs text-slate-400 mt-1">{materials.totalItemsWithMovement || 0} materials used</p>
                    </CardContent>
                </Card>

                <Card className="border-t-4 border-t-orange-500 shadow-sm print:border-t-2 print:border-black">
                    <CardContent className="p-5">
                        <div className="text-sm font-medium text-slate-500 mb-1">Total Man-Days</div>
                        <div className="text-3xl font-bold text-orange-600">{totalManDays}</div>
                        <p className="text-xs text-slate-400 mt-1">Recorded via daily logs</p>
                    </CardContent>
                </Card>

                <Card className="border-t-4 border-t-blue-500 shadow-sm print:border-t-2 print:border-black">
                    <CardContent className="p-5">
                        <div className="text-sm font-medium text-slate-500 mb-1">Bills Generated</div>
                        <div className="text-2xl font-bold text-blue-700">{formatLKR(financials.totalAmount)}</div>
                        <p className="text-xs text-slate-400 mt-1">{financials.bills.length} draft/submitted</p>
                    </CardContent>
                </Card>
            </div>

            {/* Columns: Progress & Materials */}
            <div className="grid md:grid-cols-2 gap-8 pt-6">

                {/* Progress Highlights */}
                <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2 border-b pb-2">
                        <TrendingUp className="h-5 w-5 text-indigo-500" />
                        Progress Highlights
                    </h3>

                    <div className="space-y-4">
                        {(!progress.hasData) ? (
                            <p className="text-slate-500 text-sm italic">No progress data logged for this month.</p>
                        ) : (
                            <>
                                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <span className="block text-slate-500">Working Days</span>
                                            <span className="font-bold text-lg text-slate-800">{progress.workingDays}</span>
                                        </div>
                                        <div>
                                            <span className="block text-slate-500">Total Log Entries</span>
                                            <span className="font-bold text-lg text-slate-800">{progress.totalLogs}</span>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="font-semibold text-sm text-slate-700 mb-3">Top Activities:</h4>
                                    <ul className="space-y-3">
                                        {topActivities.map((act, i) => (
                                            <li key={i} className="flex justify-between items-start border-l-2 border-slate-200 pl-3">
                                                <div>
                                                    <p className="font-medium text-sm text-slate-800 flex items-center gap-1.5">
                                                        {act.name.toLowerCase().includes('pipe') && <Hammer className="h-3 w-3 text-indigo-500" />}
                                                        {act.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 truncate max-w-[200px]" title={act.chainages}>
                                                        {act.chainages || 'No chainage data'}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-sm font-bold block">{act.entryCount} entries</span>
                                                    {act.avgProgress > 0 && <span className="text-xs text-emerald-600 block">Avg ~{act.avgProgress}%</span>}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Material & Financial Summary */}
                <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2 border-b pb-2">
                        <PieChart className="h-5 w-5 text-emerald-500" />
                        Top Resources Consumed
                    </h3>

                    <div className="space-y-5">
                        {(!materials.hasData) ? (
                            <p className="text-slate-500 text-sm italic">No material consumption recorded this month.</p>
                        ) : (
                            <>
                                <ul className="space-y-3">
                                    {materials.topConsumed?.slice(0, 5).map((item, i) => (
                                        <li key={i} className="flex items-center justify-between border-b border-slate-50 pb-2">
                                            <div className="min-w-0 pr-4">
                                                <p className="font-medium text-sm text-slate-800 truncate">{item.item_name}</p>
                                                <p className="text-xs text-slate-500">{item.consumed} {item.unit}</p>
                                            </div>
                                            <div className="font-semibold text-sm text-orange-700 whitespace-nowrap">
                                                {formatLKR(item.consumedValue)}
                                            </div>
                                        </li>
                                    ))}
                                </ul>

                                <div className="bg-emerald-50/50 p-4 rounded-lg border border-emerald-100 flex justify-between items-center text-sm">
                                    <span className="text-emerald-800 font-medium">All Other Materials</span>
                                    <span className="font-bold text-emerald-700">
                                        {formatLKR(
                                            materials.totalConsumedValue -
                                            (materials.topConsumed?.slice(0, 5).reduce((sum, item) => sum + item.consumedValue, 0) || 0)
                                        )}
                                    </span>
                                </div>
                            </>
                        )}

                        <h3 className="text-lg font-bold text-slate-900 mb-2 mt-6 flex items-center gap-2 border-b pb-2">
                            <Wallet className="h-5 w-5 text-blue-500" />
                            Financials / Bills
                        </h3>

                        {financials.bills.length === 0 ? (
                            <p className="text-slate-500 text-sm italic">No bills created in this period.</p>
                        ) : (
                            <ul className="space-y-2">
                                {financials.bills.map((bill, i) => (
                                    <li key={i} className="flex justify-between items-center text-sm">
                                        <span className="font-medium text-slate-700">{bill.bill_ref_no || `Bill #${i + 1}`}</span>
                                        <div className="flex items-center gap-4">
                                            <span className={`px-2 py-0.5 rounded text-xs uppercase font-semibold ${bill.status === 'certified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                                }`}>
                                                {bill.status}
                                            </span>
                                            <span className="font-bold text-slate-800">{formatLKR(Number(bill.total_amount))}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

            </div>

            {/* Formal Sign-off Block */}
            <div className="pt-16 mt-8 border-t-2 border-black grid grid-cols-2 md:grid-cols-4 gap-8">
                <div>
                    <div className="border-b border-slate-800 h-10 mb-2"></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-center text-slate-800">Prepared By</p>
                    <p className="text-[10px] text-center text-slate-500 mt-1">Project Coordinator / Engineer</p>
                </div>
                <div>
                    <div className="border-b border-slate-800 h-10 mb-2"></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-center text-slate-800">Checked By</p>
                    <p className="text-[10px] text-center text-slate-500 mt-1">Project Manager</p>
                </div>
                <div>
                    <div className="border-b border-slate-800 h-10 mb-2"></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-center text-slate-800">Reviewed By</p>
                    <p className="text-[10px] text-center text-slate-500 mt-1">Head Office / Auditor</p>
                </div>
                <div>
                    <div className="border-b border-slate-800 h-10 mb-2"></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-center text-slate-800">Approved By</p>
                    <p className="text-[10px] text-center text-slate-500 mt-1">Client Representative</p>
                </div>
            </div>

        </div>
    )
}
