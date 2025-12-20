'use client'

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    PlusCircle,
    Upload,
    Package,
    Receipt,
    ClipboardList,
    Camera
} from "lucide-react"

interface QuickActionsPanelProps {
    projectId: string
}

const actions = [
    {
        name: "Add Daily Log",
        description: "Record today's progress",
        icon: ClipboardList,
        href: (id: string) => `/dashboard/projects/${id}/logs`,
        color: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
    },
    {
        name: "Upload Evidence",
        description: "Add photos & documents",
        icon: Upload,
        href: (id: string) => `/dashboard/projects/${id}/evidence`,
        color: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
    },
    {
        name: "Add Inventory",
        description: "Receive materials",
        icon: Package,
        href: (id: string) => `/dashboard/projects/${id}/inventory`,
        color: "bg-amber-50 text-amber-600 hover:bg-amber-100"
    },
    {
        name: "Submit Bill",
        description: "Request payment",
        icon: Receipt,
        href: (id: string) => `/dashboard/projects/${id}/billing`,
        color: "bg-cyan-50 text-cyan-600 hover:bg-cyan-100"
    }
]

export function QuickActionsPanel({ projectId }: QuickActionsPanelProps) {
    return (
        <Card className="border-dashed border-2 border-slate-200 bg-slate-50/50">
            <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <PlusCircle className="h-4 w-4 text-indigo-500" />
                    Quick Actions
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-3">
                    {actions.map((action) => (
                        <Link key={action.name} href={action.href(projectId)}>
                            <Button
                                variant="ghost"
                                className={`w-full h-auto flex-col items-start gap-1 p-4 ${action.color} transition-all duration-200`}
                            >
                                <action.icon className="h-5 w-5 mb-1" />
                                <span className="font-semibold text-sm">{action.name}</span>
                                <span className="text-xs opacity-70 font-normal">{action.description}</span>
                            </Button>
                        </Link>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
