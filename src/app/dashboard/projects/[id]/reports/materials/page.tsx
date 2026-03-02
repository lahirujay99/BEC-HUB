import { notFound } from "next/navigation"
import { createClient } from "@/utils/supabase/server"
import { getMonthlyInventoryReport } from "../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, Package, CalendarDays, ArrowRightLeft, TrendingDown, Layers } from "lucide-react"
import Link from "next/link"
import { format, parse } from "date-fns"
import { PrintButton } from "../components/PrintButton"

const formatLKR = (amount: number) => {
    if (!amount) return '-'
    return `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default async function MonthlyMaterialReportPage({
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
    const { data: project } = await supabase.from('projects').select('name, contract_no').eq('id', id).single()

    if (!project) notFound()

    const report = await getMonthlyInventoryReport(id, year, month)

    const monthDate = parse(`${year}-${month.padStart(2, '0')}-01`, 'yyyy-MM-dd', new Date())
    const monthName = format(monthDate, 'MMMM yyyy')

    return (
        <div className="space-y-6 pb-20 print:p-0 print:space-y-4 max-w-6xl mx-auto">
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

            {/* Print Header */}
            <div className="mb-8 border-b-2 border-emerald-800 pb-4">
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Material Consumption Report</h1>
                        <h2 className="text-xl text-slate-600 mt-1">{project.name}</h2>
                        <p className="text-sm text-slate-500 font-mono mt-1">Contract No: {project.contract_no}</p>
                    </div>
                    <div className="text-right">
                        <div className="inline-flex items-center justify-center px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg font-semibold border border-emerald-100 print:border-none print:px-0 print:bg-transparent">
                            {monthName}
                        </div>
                    </div>
                </div>
            </div>

            {!report.hasData ? (
                <Card className="bg-slate-50 border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-slate-500">
                        <Package className="h-12 w-12 text-slate-300 mb-4" />
                        <p>No inventory movements found for {monthName}.</p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* KPI Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <Card className="bg-gradient-to-br from-white to-orange-50/50">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-orange-600 mb-2">
                                    <TrendingDown className="h-4 w-4" />
                                    <span className="text-sm font-medium">Consumed Value</span>
                                </div>
                                <div className="text-2xl font-bold text-orange-700">{formatLKR(report.totalConsumedValue)}</div>
                                <p className="text-xs text-orange-500/80 mt-1">Total materials used this month</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-white to-emerald-50/50">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-emerald-600 mb-2">
                                    <ArrowRightLeft className="h-4 w-4" />
                                    <span className="text-sm font-medium">Received Value</span>
                                </div>
                                <div className="text-2xl font-bold text-emerald-700">{formatLKR(report.totalReceivedValue)}</div>
                                <p className="text-xs text-emerald-500/80 mt-1">Total materials received this month</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-white to-blue-50/50">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-blue-600 mb-2">
                                    <Package className="h-4 w-4" />
                                    <span className="text-sm font-medium">Active Items</span>
                                </div>
                                <div className="text-3xl font-bold text-blue-700">{report.totalItemsWithMovement}</div>
                                <p className="text-xs text-blue-500/80 mt-1">items with stock or movement</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-white to-purple-50/50">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-purple-600 mb-2">
                                    <Layers className="h-4 w-4" />
                                    <span className="text-sm font-medium">Categories</span>
                                </div>
                                <div className="text-3xl font-bold text-purple-700">{report.categorySummary.length}</div>
                                <p className="text-xs text-purple-500/80 mt-1">categories showing consumption</p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-6 md:grid-cols-3 print:block print:space-y-6">

                        {/* Top Consumed Materials & Categories */}
                        <div className="md:col-span-1 space-y-6">
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-base text-slate-800">Consumption by Category</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableBody>
                                            {report.categorySummary?.map((cat, i) => (
                                                <TableRow key={i}>
                                                    <TableCell className="py-3 text-sm">{cat.name}</TableCell>
                                                    <TableCell className="py-3 text-right font-medium">{formatLKR(cat.value)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                                        <TrendingDown className="h-4 w-4 text-orange-500" />
                                        Top Consumed
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <ul className="space-y-4">
                                        {report.topConsumed?.map((item, i) => (
                                            <li key={i} className="flex flex-col gap-1">
                                                <div className="flex justify-between items-start text-sm">
                                                    <span className="font-medium text-slate-800">{item.item_name}</span>
                                                    <span className="font-bold text-orange-600">{formatLKR(item.consumedValue)}</span>
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    Qty: {item.consumed} {item.unit} • {item.item_code}
                                                </div>
                                            </li>
                                        ))}
                                        {(!report.topConsumed || report.topConsumed.length === 0) && (
                                            <li className="text-slate-400 italic text-sm">No consumption recorded this month.</li>
                                        )}
                                    </ul>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Main Full Inventory Table */}
                        <div className="md:col-span-2">
                            <Card className="shadow-sm h-full">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                        <Package className="h-5 w-5 text-emerald-500" />
                                        Full Stock Movement
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0 overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-slate-50">
                                            <TableRow>
                                                <TableHead>Item</TableHead>
                                                <TableHead className="text-right">Opening</TableHead>
                                                <TableHead className="text-right text-emerald-600">Recv/Rtn</TableHead>
                                                <TableHead className="text-right text-orange-600">Used/Adj</TableHead>
                                                <TableHead className="text-right bg-slate-100 font-bold">Closing</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {report.items?.map((item, i) => (
                                                <TableRow key={i} className="text-sm">
                                                    <TableCell className="max-w-[200px]">
                                                        <div className="font-medium truncate" title={item.item_name}>{item.item_name}</div>
                                                        <div className="text-xs text-slate-500">{item.unit} • {item.category}</div>
                                                    </TableCell>
                                                    <TableCell className="text-right text-slate-500">{item.openingStock}</TableCell>
                                                    <TableCell className="text-right text-emerald-600">{item.received > 0 ? `+${item.received}` : '-'}</TableCell>
                                                    <TableCell className="text-right text-orange-600">{(item.consumed + item.adjusted) > 0 ? `-${(item.consumed + item.adjusted)}` : '-'}</TableCell>
                                                    <TableCell className="text-right bg-slate-50 font-bold">{item.closingStock}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>

                    </div>
                </>
            )}

            {/* Print Footer */}
            <div className="hidden print:flex justify-between mt-16 pt-8 border-t border-slate-400 text-sm">
                <div className="w-48 text-center pt-2 border-t border-slate-800 font-medium">Prepared By (Store Keeper)</div>
                <div className="w-48 text-center pt-2 border-t border-slate-800 font-medium">Checked By (Engineer)</div>
                <div className="w-48 text-center pt-2 border-t border-slate-800 font-medium">Approved By (PM)</div>
            </div>
        </div>
    )
}
