'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useRef, useState, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  ClipboardList,
  FileImage,
  Package,
  ScrollText,
  GanttChart,
  Settings,
  BarChart3,
} from "lucide-react"

export function ProjectNav({ projectId, isAuditor = false }: { projectId: string, isAuditor?: boolean }) {
  const pathname = usePathname()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [showLeftFade, setShowLeftFade] = useState(false)
  const [showRightFade, setShowRightFade] = useState(false)

  const baseUrl = `/dashboard/projects/${projectId}`

  const tabs = [
    { name: "Overview", href: baseUrl, icon: LayoutDashboard },
    { name: "Daily Logs", href: `${baseUrl}/logs`, icon: ClipboardList },
    { name: "Evidence & Files", href: `${baseUrl}/evidence`, icon: FileImage },
    { name: "Project Inventory", href: `${baseUrl}/inventory`, icon: Package },
    { name: "Contract Data", href: `${baseUrl}/contract`, icon: ScrollText },
    { name: "Reports", href: `${baseUrl}/reports`, icon: BarChart3 },
    { name: "Programme", href: `${baseUrl}/programme`, icon: GanttChart },
    { name: "Settings", href: `${baseUrl}/settings`, icon: Settings },
  ]

  const visibleTabs = isAuditor ? tabs.filter(tab => tab.name !== "Settings") : tabs

  const checkOverflow = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setShowLeftFade(el.scrollLeft > 4)
    setShowRightFade(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    checkOverflow()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', checkOverflow)
    window.addEventListener('resize', checkOverflow)
    return () => {
      el.removeEventListener('scroll', checkOverflow)
      window.removeEventListener('resize', checkOverflow)
    }
  }, [checkOverflow])

  return (
    <div className="relative">
      {/* Left fade indicator */}
      {showLeftFade && (
        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
      )}

      <div
        ref={scrollRef}
        className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-2 px-4 md:px-6"
      >
        {visibleTabs.map((tab) => {
          const isActive = tab.href === baseUrl
            ? pathname === baseUrl
            : pathname?.startsWith(tab.href)

          const Icon = tab.icon

          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all duration-200 rounded-md whitespace-nowrap",
                isActive
                  ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              )}
            >
              <Icon className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                isActive ? "text-white" : "text-slate-400"
              )} />
              {tab.name}
            </Link>
          )
        })}
      </div>

      {/* Right fade indicator */}
      {showRightFade && (
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
      )}
    </div>
  )
}