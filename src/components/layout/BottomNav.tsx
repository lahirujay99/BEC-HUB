'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, FolderKanban, Users, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
    { label: 'Home', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Projects', href: '/dashboard/projects', icon: FolderKanban },
    { label: 'HR', href: '/dashboard/hr', icon: Users },
    { label: 'Docs', href: '/dashboard/documents', icon: FileText },
]

export function BottomNav() {
    const pathname = usePathname()

    return (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md safe-area-bottom pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center justify-around h-16 px-2">
                {navItems.map((item) => {
                    const isActive = item.href === '/dashboard'
                        ? pathname === '/dashboard'
                        : pathname?.startsWith(item.href)

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex flex-col items-center justify-center gap-1 w-full h-full text-xs font-medium transition-colors tap-highlight-transparent",
                                isActive ? "text-indigo-600" : "text-slate-500 hover:text-slate-900"
                            )}
                        >
                            <item.icon className={cn("h-5 w-5 mb-0.5", isActive && "text-indigo-600")} />
                            <span className="truncate w-full text-center px-1">{item.label}</span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
