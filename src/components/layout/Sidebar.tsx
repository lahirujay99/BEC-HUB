'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  FileText,
  HardHat,
  Settings,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"

const sidebarItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "HR & Payroll", href: "/dashboard/hr", icon: Users },
  { label: "Doc Library", href: "/dashboard/documents", icon: FileText },
]

export function Sidebar({ role }: { role?: string }) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Persist collapse state on client side
  useEffect(() => {
    const saved = localStorage.getItem('bec-hub-sidebar-collapsed')
    if (saved === 'true') {
      setIsCollapsed(true)
    } else if (window.innerWidth >= 768 && window.innerWidth < 1024) {
      // Auto-collapse on tablet landscape
      setIsCollapsed(true)
    }
  }, [])

  const toggleCollapse = () => {
    const newVal = !isCollapsed
    setIsCollapsed(newVal)
    localStorage.setItem('bec-hub-sidebar-collapsed', String(newVal))
  }

  // Filter items based on role
  const visibleItems = sidebarItems.filter(item => {
    if (item.label === "HR & Payroll" && (role === 'auditor' || role === 'laborer')) {
      return false
    }
    return true
  })

  return (
    <div className={cn(
      "hidden h-screen flex-col bg-gradient-to-b from-[#0F1729] to-[#131B2E] text-white md:flex flex-shrink-0 transition-all duration-300 relative group",
      isCollapsed ? "w-20" : "w-64"
    )}>
      {/* Collapse Toggle Button */}
      <button
        onClick={toggleCollapse}
        className="absolute -right-3 top-6 flex h-6 w-6 items-center justify-center rounded-full bg-[#131B2E] border-2 border-[#1B3A6B]/30 text-[#9CA3AF] hover:text-white hover:bg-[#1B3A6B]/50 transition-colors z-50 opacity-0 group-hover:opacity-100"
      >
        {isCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>

      {/* Logo */}
      <div className={cn("flex items-center gap-3 p-6", isCollapsed && "justify-center px-2")}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B3A6B] shadow-lg shadow-[#1B3A6B]/30">
          <HardHat className="h-5 w-5 text-white" />
        </div>
        {!isCollapsed && (
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight truncate">BEC Hub</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider truncate">Operations v1.0</p>
          </div>
        )}
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 overflow-x-hidden">
        {!isCollapsed && (
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            Main Menu
          </p>
        )}
        <nav className="space-y-1">
          {visibleItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href))

            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-[#1B3A6B] text-white shadow-lg shadow-[#1B3A6B]/30"
                    : "text-slate-400 hover:bg-[#1B3A6B]/20 hover:text-white",
                  isCollapsed && "justify-center px-0"
                )}
              >
                <item.icon className={cn("h-5 w-5 shrink-0", isActive ? "text-white" : "opacity-70")} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* System Section */}
        {role === 'super_admin' && (
          <div className="mt-8">
            {!isCollapsed && (
              <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
                System
              </p>
            )}
            <Link
              href="/dashboard/settings"
              title={isCollapsed ? "Settings" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-400 hover:bg-[#1B3A6B]/20 hover:text-white transition-all duration-200",
                isCollapsed && "justify-center px-0"
              )}
            >
              <Settings className="h-5 w-5 shrink-0 opacity-70" />
              {!isCollapsed && <span className="truncate">Settings</span>}
            </Link>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-700/50 overflow-hidden">
        <div className={cn("flex items-center gap-3", isCollapsed ? "justify-center px-0" : "px-2")}>
          <div className="h-2 w-2 shrink-0 rounded-full bg-[#2D8B5F] animate-pulse" />
          {!isCollapsed && <span className="text-xs text-slate-400 truncate">System Online</span>}
        </div>
      </div>
    </div>
  )
}

