'use client'

import { useState } from "react"
import { EvidenceTable } from "./EvidenceTable"
import { EvidenceCardGrid } from "./EvidenceCardGrid"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, LayoutGrid, List } from "lucide-react"

// Category Mapping
const TABS = [
    { value: "all", label: "All", categories: [] },
    { value: "correspondence", label: "Correspondence", categories: ["letter_in", "letter_out"] },
    { value: "financials", label: "Financials", categories: ["bill_submitted", "bill_certified", "supply_bill"] },
    { value: "scope_quality", label: "Scope & Quality", categories: ["boq_original", "boq_ewo", "testing_report"] },
    { value: "maps_other", label: "Maps & Other", categories: ["handover_map", "other"] },
]

export function EvidenceView({ docs }: { docs: any[] }) {
    const [activeTab, setActiveTab] = useState("all")
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
    const [search, setSearch] = useState("")

    // Filter Logic
    const filteredDocs = docs.filter(doc => {
        // 1. Tab Filter
        const currentTab = TABS.find(t => t.value === activeTab)
        if (activeTab !== "all" && currentTab) {
            if (!currentTab.categories.includes(doc.category)) return false
        }

        // 2. Search Filter
        const term = search.toLowerCase()
        if (!term) return true
        return (
            doc.name.toLowerCase().includes(term) ||
            doc.category.toLowerCase().includes(term) ||
            doc.reference_no?.toLowerCase().includes(term)
        )
    })

    return (
        <div className="space-y-6">
            {/* Header / Controls */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-white p-1 rounded-lg">
                {/* Tabs */}
                <div className="flex bg-slate-100 p-1 rounded-lg overflow-x-auto max-w-full no-scrollbar">
                    {TABS.map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => setActiveTab(tab.value)}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 whitespace-nowrap ${activeTab === tab.value
                                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-black/5"
                                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search..."
                            className="pl-9 h-9 bg-white"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center border rounded-md bg-white shadow-sm">
                        <Button
                            variant={viewMode === "grid" ? "secondary" : "ghost"}
                            size="icon"
                            className="h-9 w-9 rounded-none rounded-l-md data-[state=active]:bg-slate-100"
                            onClick={() => setViewMode("grid")}
                            aria-label="Grid view"
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </Button>
                        <Button
                            variant={viewMode === "list" ? "secondary" : "ghost"}
                            size="icon"
                            className="h-9 w-9 rounded-none rounded-r-md"
                            onClick={() => setViewMode("list")}
                            aria-label="List view"
                        >
                            <List className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="min-h-[300px]">
                {viewMode === "grid" ? (
                    <EvidenceCardGrid docs={filteredDocs} />
                ) : (
                    // In List view, we pass filtered docs to EvidenceTable.
                    // Note: EvidenceTable has its own search bar, so users will see two search bars.
                    // This is acceptable to preserve the component exactly as is.
                    <EvidenceTable docs={filteredDocs} />
                )}
            </div>
        </div>
    )
}
