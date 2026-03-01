'use client'

import { useState, useMemo } from "react"
import { EvidenceCompactTable } from "./EvidenceCompactTable"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Search, FileText, Calendar, FolderOpen, ArrowUpDown, X } from "lucide-react"
import { subDays, subMonths, isAfter, parseISO } from "date-fns"

// Category Mapping with document counts
const TABS = [
    { value: "all", label: "All", categories: [] },
    { value: "ssr", label: "SSR", categories: ["ssr"] },
    { value: "ewo", label: "EWO", categories: ["boq_ewo"] },
    { value: "ipc", label: "IPC", categories: ["ipc_bill"] },
    { value: "drawings", label: "Drawings", categories: ["drawing"] },
    { value: "maps", label: "Maps", categories: ["handover_map"] },
    { value: "correspondence", label: "Correspondence", categories: ["correspondence", "letter_in", "letter_out"] },
    { value: "site_instructions", label: "Site Instructions", categories: ["site_instruction"] },
    { value: "submittals", label: "Submittals", categories: ["submittal"] },
    { value: "reports", label: "Reports", categories: ["quality_report", "progress_report", "testing_report"] },
    { value: "other", label: "Other", categories: ["other", "bill_submitted", "bill_certified", "supply_bill", "boq_original"] },
]

// Date Range Options
const DATE_RANGES = [
    { value: "all", label: "All Time" },
    { value: "7days", label: "Last 7 Days" },
    { value: "30days", label: "Last 30 Days" },
    { value: "3months", label: "Last 3 Months" },
    { value: "6months", label: "Last 6 Months" },
]

// File Type Options
const FILE_TYPES = [
    { value: "all", label: "All Types" },
    { value: "images", label: "Images", extensions: ["jpg", "jpeg", "png", "gif", "webp", "svg"] },
    { value: "documents", label: "Documents", extensions: ["pdf", "doc", "docx"] },
    { value: "spreadsheets", label: "Spreadsheets", extensions: ["xls", "xlsx", "csv"] },
]

// Sort Options
const SORT_OPTIONS = [
    { value: "date_desc", label: "Newest First" },
    { value: "date_asc", label: "Oldest First" },
    { value: "name_asc", label: "Name (A-Z)" },
    { value: "name_desc", label: "Name (Z-A)" },
    { value: "category_asc", label: "Category (A-Z)" },
]

// Helper to check file extension
const getFileExtension = (url: string) => {
    if (!url) return ""
    return url.split('.').pop()?.toLowerCase() || ""
}

export function EvidenceView({ docs, isReadOnly = false }: {
    docs: { id: string; category: string; doc_date: string; file_url: string; name: string; reference_no?: string; description?: string; status?: string; certified_file_url?: string }[],
    isReadOnly?: boolean
}) {
    const [activeTab, setActiveTab] = useState("all")
    const [search, setSearch] = useState("")
    const [dateRange, setDateRange] = useState("all")
    const [fileType, setFileType] = useState("all")
    const [sortBy, setSortBy] = useState("date_desc")

    // Count documents per category (based on original docs, not filtered)
    const getCategoryCount = (categories: string[]) => {
        if (categories.length === 0) return docs.length
        return docs.filter(doc => categories.includes(doc.category)).length
    }

    // Check if any filters are active
    const hasActiveFilters = dateRange !== "all" || fileType !== "all" || search !== ""

    // Clear all filters
    const clearFilters = () => {
        setDateRange("all")
        setFileType("all")
        setSearch("")
        setActiveTab("all")
    }

    // Filtered and Sorted Documents
    const filteredDocs = useMemo(() => {
        const result = docs.filter(doc => {
            // 1. Tab/Category Filter
            const currentTab = TABS.find(t => t.value === activeTab)
            if (activeTab !== "all" && currentTab) {
                if (!currentTab.categories.includes(doc.category)) return false
            }

            // 2. Date Range Filter
            if (dateRange !== "all") {
                const docDate = parseISO(doc.doc_date)
                const now = new Date()
                let cutoffDate: Date

                switch (dateRange) {
                    case "7days":
                        cutoffDate = subDays(now, 7)
                        break
                    case "30days":
                        cutoffDate = subDays(now, 30)
                        break
                    case "3months":
                        cutoffDate = subMonths(now, 3)
                        break
                    case "6months":
                        cutoffDate = subMonths(now, 6)
                        break
                    default:
                        cutoffDate = new Date(0)
                }

                if (!isAfter(docDate, cutoffDate)) return false
            }

            // 3. File Type Filter
            if (fileType !== "all") {
                const ext = getFileExtension(doc.file_url)
                const typeConfig = FILE_TYPES.find(t => t.value === fileType)
                if (typeConfig?.extensions && !typeConfig.extensions.includes(ext)) {
                    return false
                }
            }

            // 4. Search Filter
            const term = search.toLowerCase()
            if (term) {
                const matchesSearch = (
                    doc.name.toLowerCase().includes(term) ||
                    doc.category.toLowerCase().includes(term) ||
                    doc.reference_no?.toLowerCase().includes(term) ||
                    doc.description?.toLowerCase().includes(term)
                )
                if (!matchesSearch) return false
            }

            return true
        })

        // Sort
        result.sort((a, b) => {
            switch (sortBy) {
                case "date_desc":
                    return new Date(b.doc_date).getTime() - new Date(a.doc_date).getTime()
                case "date_asc":
                    return new Date(a.doc_date).getTime() - new Date(b.doc_date).getTime()
                case "name_asc":
                    return a.name.localeCompare(b.name)
                case "name_desc":
                    return b.name.localeCompare(a.name)
                case "category_asc":
                    return a.category.localeCompare(b.category)
                default:
                    return 0
            }
        })

        return result
    }, [docs, activeTab, dateRange, fileType, search, sortBy])

    return (
        <div className="space-y-4">
            {/* Category Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl overflow-x-auto max-w-full no-scrollbar">
                {TABS.map(tab => {
                    const count = getCategoryCount(tab.categories)
                    return (
                        <button
                            key={tab.value}
                            onClick={() => setActiveTab(tab.value)}
                            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 whitespace-nowrap flex items-center gap-2 ${activeTab === tab.value
                                ? "bg-white text-slate-900 shadow-sm ring-1 ring-black/5"
                                : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                                }`}
                        >
                            {tab.label}
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${activeTab === tab.value
                                ? "bg-slate-900 text-white"
                                : "bg-slate-200 text-slate-600"
                                }`}>
                                {count}
                            </span>
                        </button>
                    )
                })}
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col lg:flex-row gap-3 p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
                {/* Left Section - Filters */}
                <div className="flex flex-wrap items-center gap-2 flex-1">
                    {/* Date Range Filter */}
                    <div className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <Select value={dateRange} onValueChange={setDateRange}>
                            <SelectTrigger className="w-[140px] h-9 text-sm border-slate-200 bg-slate-50 hover:bg-slate-100">
                                <SelectValue placeholder="Date Range" />
                            </SelectTrigger>
                            <SelectContent>
                                {DATE_RANGES.map(range => (
                                    <SelectItem key={range.value} value={range.value}>
                                        {range.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* File Type Filter */}
                    <div className="flex items-center gap-1.5">
                        <FolderOpen className="h-4 w-4 text-slate-400" />
                        <Select value={fileType} onValueChange={setFileType}>
                            <SelectTrigger className="w-[130px] h-9 text-sm border-slate-200 bg-slate-50 hover:bg-slate-100">
                                <SelectValue placeholder="File Type" />
                            </SelectTrigger>
                            <SelectContent>
                                {FILE_TYPES.map(type => (
                                    <SelectItem key={type.value} value={type.value}>
                                        {type.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Sort */}
                    <div className="flex items-center gap-1.5">
                        <ArrowUpDown className="h-4 w-4 text-slate-400" />
                        <Select value={sortBy} onValueChange={setSortBy}>
                            <SelectTrigger className="w-[140px] h-9 text-sm border-slate-200 bg-slate-50 hover:bg-slate-100">
                                <SelectValue placeholder="Sort By" />
                            </SelectTrigger>
                            <SelectContent>
                                {SORT_OPTIONS.map(sort => (
                                    <SelectItem key={sort.value} value={sort.value}>
                                        {sort.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Clear Filters */}
                    {hasActiveFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearFilters}
                            className="h-9 px-2 text-slate-500 hover:text-slate-700"
                        >
                            <X className="h-4 w-4 mr-1" />
                            Clear
                        </Button>
                    )}
                </div>

                {/* Right Section - Search */}
                <div className="relative w-full lg:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search documents..."
                        className="pl-10 h-9 bg-slate-50 border-slate-200 rounded-lg focus-visible:ring-slate-300"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {/* Results Info */}
            <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-slate-500">
                    <FileText className="h-4 w-4" />
                    <span>
                        Showing <span className="font-semibold text-slate-700">{filteredDocs.length}</span> of {docs.length} documents
                        {search && <> matching &quot;<span className="font-medium">{search}</span>&quot;</>}
                    </span>
                </div>
            </div>

            {/* Compact Table */}
            <EvidenceCompactTable docs={filteredDocs} isReadOnly={isReadOnly} />
        </div>
    )
}
