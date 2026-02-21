'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  ClipboardList,
  FileImage,
  Package,
  ScrollText,
  GanttChart,
  Settings
} from "lucide-react"

export function ProjectNav({ projectId }: { projectId: string }) {
  const pathname = usePathname()

  // Base path for this project
  const baseUrl = `/dashboard/projects/${projectId}`

  const tabs = [
    { name: "Overview", href: baseUrl, icon: LayoutDashboard },
    { name: "Daily Logs", href: `${baseUrl}/logs`, icon: ClipboardList },
    { name: "Evidence & Files", href: `${baseUrl}/evidence`, icon: FileImage },
    { name: "Project Inventory", href: `${baseUrl}/inventory`, icon: Package },
    { name: "Contract Data", href: `${baseUrl}/contract`, icon: ScrollText },
    { name: "Programme", href: `${baseUrl}/programme`, icon: GanttChart },
    { name: "Settings", href: `${baseUrl}/settings`, icon: Settings },
  ]

  return (
    <div className="flex items-center gap-1 -mb-px overflow-x-auto scrollbar-hide">
      {tabs.map((tab) => {
        const isActive = tab.href === baseUrl
          ? pathname === baseUrl
          : pathname?.startsWith(tab.href)

        const Icon = tab.icon

        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-200 border-b-2 whitespace-nowrap",
              isActive
                ? "border-indigo-600 text-indigo-600 bg-indigo-50/50"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 hover:border-slate-200"
            )}
          >
            <Icon className={cn(
              "h-4 w-4 transition-colors",
              isActive ? "text-indigo-500" : "text-slate-400"
            )} />
            {tab.name}
          </Link>
        )
      })}
    </div>
  )
}