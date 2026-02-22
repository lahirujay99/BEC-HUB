'use client'

import { usePathname } from "next/navigation"
import Link from "next/link"
import { Bell, Settings, ChevronRight, ChevronDown, LogOut, User as UserIcon, Home } from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import type { User } from "@supabase/supabase-js"

interface Profile {
    id: string
    full_name: string | null
    avatar_url: string | null
    role: string | null
}

interface HeaderProps {
    user: User
    profile: Profile | null
    onSignOut: () => Promise<void>
}

// Generate breadcrumbs from pathname
function generateBreadcrumbs(pathname: string) {
    const segments = pathname.split('/').filter(Boolean)
    const breadcrumbs: { label: string; href: string; isLast: boolean }[] = []

    let currentPath = ''
    segments.forEach((segment, index) => {
        currentPath += `/${segment}`
        const label = segment
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')

        breadcrumbs.push({
            label,
            href: currentPath,
            isLast: index === segments.length - 1
        })
    })

    return breadcrumbs
}

export function Header({ user, profile, onSignOut }: HeaderProps) {
    const pathname = usePathname()
    const breadcrumbs = generateBreadcrumbs(pathname || '/dashboard')

    const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User'
    const userRole = profile?.role || 'Team Member'
    const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

    return (
        <div className="sticky top-0 z-40">
            {/* Gradient top border accent line */}
            <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

            <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-6 backdrop-blur-md transition-all duration-200">
                {/* Left: Breadcrumbs */}
                <nav className="flex flex-1 items-center gap-1.5 min-w-0 text-sm">
                    <Link
                        href="/dashboard"
                        className="flex shrink-0 items-center gap-1.5 text-slate-500 transition-colors hover:text-slate-900"
                    >
                        <Home className="h-4 w-4 shrink-0" />
                        <span className="hidden sm:inline shrink-0">Home</span>
                    </Link>

                    {breadcrumbs.slice(1).map((crumb) => (
                        <div key={crumb.href} className="flex min-w-0 shrink items-center gap-1.5">
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                            {crumb.isLast ? (
                                <span className="truncate font-medium text-slate-900" title={crumb.label}>{crumb.label}</span>
                            ) : (
                                <Link
                                    href={crumb.href}
                                    className="truncate text-slate-500 transition-colors hover:text-slate-900"
                                    title={crumb.label}
                                >
                                    {crumb.label}
                                </Link>
                            )}
                        </div>
                    ))}
                </nav>

                {/* Right: Actions & Profile */}
                <div className="flex shrink-0 items-center gap-3">
                    {/* Notification Bell */}
                    <button
                        className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900"
                        aria-label="Notifications"
                    >
                        <Bell className="h-5 w-5" />
                        {/* Status indicator dot */}
                        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                    </button>

                    {/* Settings */}
                    <button
                        className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900"
                        aria-label="Settings"
                    >
                        <Settings className="h-5 w-5" />
                    </button>

                    {/* Separator */}
                    <div className="h-8 w-px bg-slate-200" />

                    {/* User Profile Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            {/* Gradient border wrapper for user profile section */}
                            <div className="rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 p-[1.5px]">
                                <button className="flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-3 transition-all duration-200 hover:bg-slate-50 focus:outline-none">
                                    <Avatar className="h-9 w-9">
                                        <AvatarImage src={profile?.avatar_url || undefined} alt={displayName} />
                                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-sm font-medium text-white">
                                            {initials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="hidden text-left md:block">
                                        <p className="text-sm font-medium text-slate-900">{displayName}</p>
                                        <p className="text-xs text-slate-500">{userRole}</p>
                                    </div>
                                    <ChevronDown className="h-4 w-4 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                                </button>
                            </div>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium">{displayName}</p>
                                    <p className="text-xs text-slate-500">{user?.email}</p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link href="/dashboard/profile" className="flex cursor-pointer items-center">
                                    <UserIcon className="mr-2 h-4 w-4" />
                                    Profile
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href="/dashboard/settings" className="flex cursor-pointer items-center">
                                    <Settings className="mr-2 h-4 w-4" />
                                    Settings
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <form action={onSignOut}>
                                    <button type="submit" className="flex w-full cursor-pointer items-center text-red-600">
                                        <LogOut className="mr-2 h-4 w-4" />
                                        Sign out
                                    </button>
                                </form>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>
        </div>
    )
}
