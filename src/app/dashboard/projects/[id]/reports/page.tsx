'use client'

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart3, Package, PieChart, ArrowRight, CalendarDays } from "lucide-react"

const months = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
]

export default function ReportsHubPage({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter()
    // Unwrapping params is necessary since we might use id
    // but here we just need to pass it in URLs

    // Default to current month and year
    const currentDate = new Date()
    const [selectedMonth, setSelectedMonth] = useState((currentDate.getMonth() + 1).toString())
    const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear().toString())

    // Generate last 5 years for the dropdown
    const years = Array.from({ length: 5 }, (_, i) => (currentDate.getFullYear() - i).toString())

    const navigateToReport = async (reportType: string) => {
        const { id } = await params
        router.push(`/dashboard/projects/${id}/reports/${reportType}?month=${selectedMonth}&year=${selectedYear}`)
    }

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Project Reports</h2>
                    <p className="text-sm text-slate-500">Generate and view monthly project reports.</p>
                </div>
            </div>

            <Card className="border-indigo-100 shadow-sm bg-gradient-to-r from-white to-indigo-50/30">
                <CardContent className="p-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3 mr-4">
                            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
                                <CalendarDays className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-800">Select Reporting Period</h3>
                                <p className="text-sm text-slate-500">Choose the month and year for all reports below.</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 sm:ml-auto w-full sm:w-auto">
                            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                                <SelectTrigger className="w-full sm:w-[160px] bg-white">
                                    <SelectValue placeholder="Select Month" />
                                </SelectTrigger>
                                <SelectContent>
                                    {months.map(m => (
                                        <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select value={selectedYear} onValueChange={setSelectedYear}>
                                <SelectTrigger className="w-[120px] bg-white">
                                    <SelectValue placeholder="Year" />
                                </SelectTrigger>
                                <SelectContent>
                                    {years.map(y => (
                                        <SelectItem key={y} value={y}>{y}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {/* Progress Report Card */}
                <Card className="group hover:border-indigo-300 hover:shadow-md transition-all duration-200">
                    <CardHeader>
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl w-fit mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            <BarChart3 className="h-6 w-6" />
                        </div>
                        <CardTitle>Monthly Progress</CardTitle>
                        <CardDescription>
                            View pipe laying metrics, working days, labour summaries, and equipment logs.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            className="w-full justify-between"
                            variant="outline"
                            onClick={() => navigateToReport('progress')}
                        >
                            View Report
                            <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                    </CardContent>
                </Card>

                {/* Materials Report Card */}
                <Card className="group hover:border-indigo-300 hover:shadow-md transition-all duration-200">
                    <CardHeader>
                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl w-fit mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                            <Package className="h-6 w-6" />
                        </div>
                        <CardTitle>Material Consumption</CardTitle>
                        <CardDescription>
                            Track inventory usage, top consumed materials by value, and monthly stock movements.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            className="w-full justify-between"
                            variant="outline"
                            onClick={() => navigateToReport('materials')}
                        >
                            View Report
                            <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                    </CardContent>
                </Card>

                {/* Executive Summary Card */}
                <Card className="group hover:border-indigo-300 hover:shadow-md transition-all duration-200">
                    <CardHeader>
                        <div className="p-3 bg-purple-50 text-purple-600 rounded-xl w-fit mb-3 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                            <PieChart className="h-6 w-6" />
                        </div>
                        <CardTitle>Executive Summary</CardTitle>
                        <CardDescription>
                            A high-level dashboard combining key KPIs across progress, materials, and finance.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            className="w-full justify-between"
                            variant="outline"
                            onClick={() => navigateToReport('summary')}
                        >
                            View Report
                            <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <div className="mt-8">
                <h3 className="text-lg font-medium mb-4">Other Reports</h3>
                <Card className="border-slate-200 shadow-sm">
                    <CardContent className="p-4 sm:p-6 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-slate-100 text-slate-600 rounded-lg hidden sm:block">
                                <Package className="h-5 w-5" />
                            </div>
                            <div>
                                <h4 className="font-medium text-slate-800">Stock Reconciliation (Custom Dates)</h4>
                                <p className="text-sm text-slate-500">Generate inventory audits across custom date ranges.</p>
                            </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={async () => {
                            const { id } = await params
                            router.push(`/dashboard/projects/${id}/inventory/reports`)
                        }}>
                            Open <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
