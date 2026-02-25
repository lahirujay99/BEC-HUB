'use client'

import { AdvanceDialog } from "@/components/hr/AdvanceDialog"
import { CreateUserDialog } from "@/components/hr/CreateUserDialog"
import { RecordPaymentDialog } from "@/components/hr/RecordPaymentDialog"
import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"

interface HRQuickActionsProps {
    allProfiles: any[] // Renaming prop to indicate it accepts all profiles for Payment Dialog
    activeProjects: any[]
    departments: any[]
    designations: any[]
    isExecutive?: boolean
}

export function HRQuickActions({ allProfiles, activeProjects, departments, designations, isExecutive }: HRQuickActionsProps) {

    // We filter laborers strictly for the Advance dialog, if that's the policy
    const laborers = allProfiles.filter(p => ['laborer', 'viewer'].includes(p.role))

    const handleExportCSV = () => {
        // Implementation for CSV export
        // For now, it's just a placeholder alerting the user
        alert("Exporting CSV is not fully implemented yet.")
    }

    if (isExecutive) {
        return (
            <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" className="bg-white text-slate-700 hover:bg-slate-50 border-slate-200 shadow-sm" onClick={handleExportCSV}>
                    <Download className="h-4 w-4 mr-2 text-slate-500" />
                    Export CSV
                </Button>
            </div>
        )
    }

    return (
        <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" className="bg-white text-slate-700 hover:bg-slate-50 border-slate-200 shadow-sm" onClick={handleExportCSV}>
                <Download className="h-4 w-4 mr-2 text-slate-500" />
                Export CSV
            </Button>

            <RecordPaymentDialog employees={allProfiles} projects={activeProjects} />
            <AdvanceDialog employees={laborers} projects={activeProjects} />

            <CreateUserDialog
                projects={activeProjects}
                departments={departments}
                designations={designations}
            />
        </div>
    )
}
