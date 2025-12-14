'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export function ProjectNav({ projectId }: { projectId: string }) {
  const pathname = usePathname()
  
  // Base path for this project
  const baseUrl = `/dashboard/projects/${projectId}`

  const tabs = [
    { name: "Overview", href: baseUrl }, // Default page
    { name: "Daily Logs", href: `${baseUrl}/logs` },
    { name: "Evidence & Files", href: `${baseUrl}/evidence` }, // The document module
    { name: "Project Inventory", href: `${baseUrl}/inventory` },
    { name: "Billing", href: `${baseUrl}/billing` },
    { name: "Settings", href: `${baseUrl}/settings` },
  ]

  return (
    <div className="flex items-center space-x-1 border-b bg-white px-6">
      {tabs.map((tab) => {
        // Check if active (Exact match for root, startsWith for others)
        const isActive = tab.href === baseUrl 
          ? pathname === baseUrl 
          : pathname?.startsWith(tab.href)

        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              "border-b-2 px-4 py-3 text-sm font-medium transition-colors",
              isActive
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
            )}
          >
            {tab.name}
          </Link>
        )
      })}
    </div>
  )
}