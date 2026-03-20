'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
    LayoutDashboard,
    FolderKanban,
    Users,
    FileText,
    HardHat,
    Settings
} from "lucide-react"
import { cn } from "@/lib/utils"

const sidebarItems = [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
    { label: "HR & Payroll", href: "/dashboard/hr", icon: Users },
    { label: "Doc Library", href: "/dashboard/documents", icon: FileText },
]

export function SidebarContent({ role, onNavigateAction }: { role?: string; onNavigateAction?: () => void }) {
    const pathname = usePathname()

    // Filter items based on role
    const visibleItems = sidebarItems.filter(item => {
        if (item.label === "HR & Payroll" && (role === 'auditor' || role === 'laborer')) {
            return false
        }
        if (item.label === "Projects" && role === 'laborer') {
            return false
        }
        if (item.label === "Doc Library" && role === 'laborer') {
            return false
        }
        return true
    })

    return (
        <>
            {/* Logo */}
            <div className="flex items-center gap-3 p-6 shrink-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-indigo shadow-lg shadow-indigo-500/30">
                    <HardHat className="h-5 w-5 text-white" />
                </div>
                <div>
                    <h1 className="text-lg font-bold tracking-tight text-white">BEC Hub</h1>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">Operations v1.0</p>
                </div>
            </div>

            {/* Main Navigation */}
            <div className="flex-1 overflow-y-auto px-3 py-4">
                <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Main Menu
                </p>
                <nav className="space-y-1">
                    {visibleItems.map((item) => {
                        const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href))

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={onNavigateAction}
                                className={cn(
                                    "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200",
                                    isActive
                                        ? "gradient-indigo text-white shadow-lg shadow-indigo-500/30"
                                        : "text-slate-400 hover:bg-slate-700/50 hover:text-white"
                                )}
                            >
                                <item.icon className={cn("h-5 w-5", isActive ? "text-white" : "opacity-70")} />
                                {item.label}
                            </Link>
                        )
                    })}
                </nav>

                {/* System Section */}
                {role === 'super_admin' && (
                    <div className="mt-8">
                        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            System
                        </p>
                        <Link
                            href="/dashboard/settings"
                            onClick={onNavigateAction}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 hover:bg-slate-700/50 hover:text-white transition-all duration-200"
                        >
                            <Settings className="h-5 w-5 opacity-70" />
                            Settings
                        </Link>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-700/50 shrink-0">
                <div className="flex items-center gap-3 px-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs text-slate-400">System Online</span>
                </div>
            </div>
        </>
    )
}
