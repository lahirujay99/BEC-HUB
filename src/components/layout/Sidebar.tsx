'use client'

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  LayoutDashboard, 
  FolderKanban, 
  Package, 
  Users, 
  FileText, 
  HardHat 
} from "lucide-react"
import { cn } from "@/lib/utils"

const sidebarItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "Inventory", href: "/dashboard/inventory", icon: Package },
  { label: "HR & Payroll", href: "/dashboard/hr", icon: Users },
  { label: "Doc Library", href: "/dashboard/documents", icon: FileText },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="hidden h-screen w-64 flex-col bg-slate-900 text-white md:flex flex-shrink-0">
      <div className="flex items-center gap-3 p-6">
        <div className="flex h-8 w-8 items-center justify-center rounded bg-indigo-500">
          <HardHat className="h-5 w-5 text-white" />
        </div>
        <div>
           <h1 className="text-lg font-bold tracking-tight">BEC Hub</h1>
           <p className="text-[10px] text-slate-400">OPERATIONS V1.0</p>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <nav className="space-y-1">
          {sidebarItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href))
                  ? "bg-indigo-600 text-white" 
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* System Area (Bottom) */}
        <div className="mt-8 px-3">
          <p className="mb-2 px-2 text-xs font-semibold uppercase text-slate-500">System</p>
          {/* We will add settings here later */}
        </div>
      </div>
    </div>
  )
}