import { Suspense } from "react"
import { notFound } from "next/navigation"
import { createClient } from "@/utils/supabase/server"
import { getMonthlyProgressReport } from "../actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, CalendarDays, ClipboardList, HardHat, Printer, Sun, CloudRain, Cloud, Hammer, Milestone, Info, TrendingUp } from "lucide-react"
import Link from "next/link"
import { format, parse } from "date-fns"
import { PrintButton } from "../components/PrintButton"

export default async function MonthlyProgressReportPage({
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

    const report = await getMonthlyProgressReport(id, year, month)

    const monthDate = parse(`${year}-${month.padStart(2, '0')}-01`, 'yyyy-MM-dd', new Date())
    const monthName = format(monthDate, 'MMMM yyyy')

    const getWeatherIcon = (weather: string) => {
        switch (weather.toLowerCase()) {
            case 'sunny': return <Sun className="h-4 w-4 text-orange-500" />
            case 'rainy': return <CloudRain className="h-4 w-4 text-blue-500" />
            case 'cloudy': return <Cloud className="h-4 w-4 text-slate-400" />
            default: return <Sun className="h-4 w-4 text-slate-400" />
        }
    }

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
            <div className="mb-8 border-b-2 border-slate-800 pb-4">
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Monthly Progress Report</h1>
                        <h2 className="text-xl text-slate-600 mt-1">{project.name}</h2>
                        <p className="text-sm text-slate-500 font-mono mt-1">Contract No: {project.contract_no}</p>
                    </div>
                    <div className="text-right">
                        <div className="inline-flex items-center justify-center px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg font-semibold border border-indigo-100 print:border-none print:px-0 print:bg-transparent">
                            {monthName}
                        </div>
                    </div>
                </div>
            </div>

            {!report.hasData ? (
                <Card className="bg-slate-50 border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-16 text-slate-500">
                        <ClipboardList className="h-12 w-12 text-slate-300 mb-4" />
                        <p>No daily logs found for {monthName}.</p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* KPI Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                        <Card className="bg-gradient-to-br from-white to-slate-50/50">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-slate-500 mb-2">
                                    <CalendarDays className="h-4 w-4" />
                                    <span className="text-sm font-medium">Working Days</span>
                                </div>
                                <div className="text-3xl font-bold text-slate-800">{report.workingDays}</div>
                                <p className="text-xs text-slate-400 mt-1">days with logged entries</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-white to-emerald-50/30">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-emerald-600 mb-2">
                                    <ClipboardList className="h-4 w-4" />
                                    <span className="text-sm font-medium">Total Logs</span>
                                </div>
                                <div className="text-3xl font-bold text-emerald-700">{report.totalLogs}</div>
                                <p className="text-xs text-emerald-400/80 mt-1">total entries recorded</p>
                            </CardContent>
                        </Card>

                        {/* BOQ Certified Value */}
                        <Card className="bg-gradient-to-br from-white to-amber-50/30">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-amber-600 mb-2">
                                    <TrendingUp className="h-4 w-4" />
                                    <span className="text-sm font-medium truncate">BOQ Certified</span>
                                </div>
                                <div className="text-2xl font-bold text-amber-700 truncate">
                                    LKR {report.boqCertifiedThisMonth?.toLocaleString(undefined, { maximumFractionDigits: 0 }) || 0}
                                </div>
                                <p className="text-xs text-amber-400/80 mt-1">value this month</p>
                            </CardContent>
                        </Card>

                        {/* BOQ Cumulative Progress */}
                        <Card className="bg-gradient-to-br from-white to-indigo-50/30">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-indigo-600 mb-2">
                                    <Milestone className="h-4 w-4" />
                                    <span className="text-sm font-medium truncate">Total Progress</span>
                                </div>
                                <div className="text-2xl font-bold text-indigo-700">
                                    {Math.round(report.boqCumulativeProgress || 0)}%
                                </div>
                                <p className="text-xs text-indigo-400/80 mt-1">SPI: {(report.spi || 0).toFixed(2)}</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-white to-blue-50/30">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-blue-600 mb-2">
                                    <HardHat className="h-4 w-4" />
                                    <span className="text-sm font-medium">Total Labour</span>
                                </div>
                                <div className="text-3xl font-bold text-blue-700">
                                    {report.labourSummary?.reduce((sum, item) => sum + item.totalManDays, 0) || 0}
                                </div>
                                <p className="text-xs text-blue-400/80 mt-1">man-days this month</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-white to-cyan-50/30">
                            <CardContent className="p-5">
                                <div className="flex items-center gap-3 text-cyan-600 mb-2">
                                    <Milestone className="h-4 w-4" />
                                    <span className="text-sm font-medium">Pipe Laid</span>
                                </div>
                                <div className="text-3xl font-bold text-cyan-700">
                                    {report.totalPipeLaidMeters.toLocaleString(undefined, { maximumFractionDigits: 0 })}m
                                </div>
                                <p className="text-xs text-cyan-400/80 mt-1">from materials</p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-6 md:grid-cols-3 print:block print:space-y-6">

                        {/* Main Activity Table */}
                        <div className="md:col-span-2 space-y-6">
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-lg flex items-center gap-2 text-indigo-500">
                                        <Hammer className="h-5 w-5 text-indigo-500" />
                                        Activity Breakdown
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader className="bg-slate-50">
                                            <TableRow>
                                                <TableHead>Activity Type</TableHead>
                                                <TableHead className="text-center">Entries</TableHead>
                                                <TableHead className="text-center">Avg % / Day</TableHead>
                                                <TableHead>Chainages Worked</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {report.activitySummary?.map((act, i) => (
                                                <TableRow key={i}>
                                                    <TableCell className="font-medium">
                                                        <div className="flex items-center gap-2">
                                                            {act.name.toLowerCase().includes('pipe') && <Milestone className="h-3.5 w-3.5 text-indigo-500" />}
                                                            {act.name}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <Badge variant={act.entryCount > 5 ? "default" : "secondary"}>
                                                            {act.entryCount}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-center font-mono text-sm text-slate-600">
                                                        {act.avgProgress > 0 ? `${act.avgProgress}%` : '-'}
                                                    </TableCell>
                                                    <TableCell className="text-xs text-slate-500 max-w-[200px] truncate" title={act.chainages}>
                                                        {act.chainages || '-'}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            {/* Highlights */}
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-lg flex items-center gap-2 text-amber-500">
                                        <Info className="h-5 w-5 text-amber-500" />
                                        Work Description Highlights
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <ul className="space-y-4">
                                        {report.highlights?.map((h, i) => (
                                            <li key={i} className="flex gap-4 items-start text-sm">
                                                <div className="min-w-[80px] font-mono text-xs text-slate-400 pt-0.5">
                                                    {format(parse(h.date, 'yyyy-MM-dd', new Date()), 'MMM dd')}
                                                </div>
                                                <div className="text-slate-700 bg-slate-50 px-3 py-2 rounded-md flex-1">
                                                    {h.text}
                                                </div>
                                            </li>
                                        ))}
                                        {(!report.highlights || report.highlights.length === 0) && (
                                            <li className="text-slate-400 italic text-sm py-2">No detailed work descriptions found for this period.</li>
                                        )}
                                    </ul>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Right Column: Labour, Equipment, Weather */}
                        <div className="space-y-6">

                            {/* Weather */}
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-base text-slate-800">Weather Days</CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 grid grid-cols-2 gap-4">
                                    {Object.entries(report.weather || {}).map(([condition, count]) => (
                                        <div key={condition} className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-100">
                                            <div className="flex items-center gap-2 capitalize text-sm font-medium text-slate-700">
                                                {getWeatherIcon(condition)}
                                                {condition}
                                            </div>
                                            <span className="font-bold text-slate-900">{count}</span>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            {/* Labour */}
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-base text-slate-800">Labour Usage (Man-Days)</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableBody>
                                            {report.labourSummary?.map((l, i) => (
                                                <TableRow key={i}>
                                                    <TableCell className="py-3 text-sm">{l.category}</TableCell>
                                                    <TableCell className="py-3 text-right font-medium">{l.totalManDays}</TableCell>
                                                </TableRow>
                                            ))}
                                            {(!report.labourSummary || report.labourSummary.length === 0) && (
                                                <TableRow>
                                                    <TableCell colSpan={2} className="text-center text-sm text-slate-400 py-4">No labour recorded</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            {/* Equipment */}
                            <Card className="shadow-sm">
                                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                                    <CardTitle className="text-base text-slate-800">Equipment Usage (Hours)</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableBody>
                                            {report.equipmentSummary?.map((e, i) => (
                                                <TableRow key={i}>
                                                    <TableCell className="py-3 text-sm">{e.name}</TableCell>
                                                    <TableCell className="py-3 text-right font-medium">{e.totalHours}h</TableCell>
                                                </TableRow>
                                            ))}
                                            {(!report.equipmentSummary || report.equipmentSummary.length === 0) && (
                                                <TableRow>
                                                    <TableCell colSpan={2} className="text-center text-sm text-slate-400 py-4">No equipment recorded</TableCell>
                                                </TableRow>
                                            )}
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
                <div className="w-48 text-center pt-2 border-t border-slate-800 font-medium">Prepared By</div>
                <div className="w-48 text-center pt-2 border-t border-slate-800 font-medium">Project Manager checked</div>
                <div className="w-48 text-center pt-2 border-t border-slate-800 font-medium">Client / Consultant</div>
            </div>
        </div>
    )
}
