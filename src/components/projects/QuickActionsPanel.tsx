'use client'

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
    PlusCircle,
    Upload,
    Package,
    ClipboardList,
    ListTodo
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
        color: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 hover:shadow-sm"
    },
    {
        name: "Upload Evidence",
        description: "Add photos & documents",
        icon: Upload,
        href: (id: string) => `/dashboard/projects/${id}/evidence`,
        color: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:shadow-sm"
    },
    {
        name: "Add Inventory",
        description: "Receive materials",
        icon: Package,
        href: (id: string) => `/dashboard/projects/${id}/inventory`,
        color: "bg-amber-50 text-amber-600 hover:bg-amber-100 hover:shadow-sm"
    },
    {
        name: "Add Task",
        description: "Plan programme tasks",
        icon: ListTodo,
        href: (id: string) => `/dashboard/projects/${id}/programme`,
        color: "bg-purple-50 text-purple-600 hover:bg-purple-100 hover:shadow-sm"
    }
]

export function QuickActionsPanel({ projectId }: QuickActionsPanelProps) {
    return (
        <Card className="overflow-hidden">
            <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-indigo-50/30">
                <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <PlusCircle className="h-4 w-4 text-indigo-500" />
                    Quick Actions
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
                <div className="grid grid-cols-2 gap-3">
                    {actions.map((action) => (
                        <Link key={action.name} href={action.href(projectId)}>
                            <Button
                                variant="ghost"
                                className={`w-full h-auto flex-col items-start gap-1 p-4 ${action.color} transition-all duration-200`}
                            >
                                <action.icon className="h-5 w-5 mb-1" />
                                <span className="font-semibold text-sm">{action.name}</span>
                                <span className="text-xs opacity-75 font-normal">{action.description}</span>
                            </Button>
                        </Link>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
