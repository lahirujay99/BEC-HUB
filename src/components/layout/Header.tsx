'use client'

import { usePathname } from "next/navigation"
import Link from "next/link"
import { useState } from "react"
import { Settings, ChevronRight, ChevronDown, LogOut, User as UserIcon, Home } from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { NotificationBell } from "./notifications/NotificationBell"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SignOutOverlay } from "@/components/ui/sign-out-overlay"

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

import { MobileSidebar } from "./MobileSidebar"

export function Header({ user, profile, onSignOut }: HeaderProps) {
    const pathname = usePathname()
    const breadcrumbs = generateBreadcrumbs(pathname || '/dashboard')
    const [isSigningOut, setIsSigningOut] = useState(false)

    const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User'
    const userRole = profile?.role || 'Team Member'
    const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

    return (
        <div className="sticky top-0 z-40">
            <SignOutOverlay isVisible={isSigningOut} />
            {/* Gradient top border accent line */}
            <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

            <header className="flex h-14 md:h-16 items-center justify-between gap-2 md:gap-4 border-b border-slate-200/80 bg-white/80 px-3 md:px-6 backdrop-blur-md transition-all duration-200">
                {/* Left: Hamburger (mobile) + Breadcrumbs */}
                <div className="flex flex-1 items-center gap-2 min-w-0">
                    <div className="md:hidden">
                        <MobileSidebar role={profile?.role || undefined} />
                    </div>

                    <nav className="hidden md:flex items-center gap-1.5 text-sm min-w-0">
                        <Link
                            href="/dashboard"
                            className="flex shrink-0 items-center gap-1.5 text-slate-500 transition-colors hover:text-slate-900"
                        >
                            <Home className="h-4 w-4 shrink-0" />
                            <span className="shrink-0">Home</span>
                        </Link>

                        {breadcrumbs.slice(1).map((crumb) => (
                            <div key={crumb.href} className="flex min-w-0 shrink items-center gap-1.5">
                                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                                {crumb.isLast ? (
                                    <span className="truncate max-w-[150px] lg:max-w-[300px] font-medium text-slate-900" title={crumb.label}>{crumb.label}</span>
                                ) : (
                                    <Link
                                        href={crumb.href}
                                        className="truncate max-w-[150px] lg:max-w-none text-slate-500 transition-colors hover:text-slate-900"
                                        title={crumb.label}
                                    >
                                        {crumb.label}
                                    </Link>
                                )}
                            </div>
                        ))}
                    </nav>

                    {/* Mobile: show only current page name */}
                    <span className="md:hidden text-lg font-semibold text-slate-900 truncate ml-1">
                        {breadcrumbs[breadcrumbs.length - 1]?.label || 'Dashboard'}
                    </span>
                </div>

                {/* Right: Actions & Profile */}
                <div className="flex shrink-0 items-center gap-2 md:gap-3">
                    {/* Notification Bell */}
                    <NotificationBell />

                    {/* Settings - Hidden on mobile, accessible via sidebar */}
                    {userRole === 'super_admin' && (
                        <button
                            className="hidden md:flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900"
                            aria-label="Settings"
                        >
                            <Settings className="h-5 w-5" />
                        </button>
                    )}

                    {/* Separator */}
                    <div className="hidden md:block h-8 w-px bg-slate-200" />

                    {/* User Profile Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            {/* Gradient border wrapper for user profile section */}
                            <div className="rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 p-[1.5px] shrink-0">
                                <button className="flex items-center gap-2 md:gap-3 rounded-full bg-white py-1 md:py-1.5 pl-1 md:pl-1.5 pr-1 md:pr-3 transition-all duration-200 hover:bg-slate-50 focus:outline-none max-w-[140px] md:max-w-none">
                                    <Avatar className="h-7 w-7 md:h-9 md:w-9 shrink-0">
                                        <AvatarImage src={profile?.avatar_url || undefined} alt={displayName} />
                                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-xs md:text-sm font-medium text-white">
                                            {initials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="hidden text-left sm:block truncate">
                                        <p className="text-xs md:text-sm font-medium text-slate-900 leading-tight truncate">{displayName}</p>
                                        <p className="hidden md:block text-[10px] md:text-xs text-slate-500 capitalize">{userRole.replace('_', ' ')}</p>
                                    </div>
                                    <ChevronDown className="hidden sm:block h-3 w-3 md:h-4 md:w-4 shrink-0 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180" />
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
                            {userRole === 'super_admin' && (
                                <DropdownMenuItem asChild>
                                    <Link href="/dashboard/settings" className="flex cursor-pointer items-center">
                                        <Settings className="mr-2 h-4 w-4" />
                                        Settings
                                    </Link>
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <button 
                                    onClick={async (e) => {
                                        e.preventDefault();
                                        setIsSigningOut(true);
                                        // Brief 800ms delay to ensure the user perceives the security lock screen
                                        await new Promise(r => setTimeout(r, 800));
                                        await onSignOut();
                                    }} 
                                    disabled={isSigningOut}
                                    className="flex w-full cursor-pointer items-center text-red-600 outline-none hover:bg-red-50 focus:bg-red-50 p-2 rounded-sm"
                                >
                                    <LogOut className="mr-2 h-4 w-4" />
                                    {isSigningOut ? 'Signing out...' : 'Sign out'}
                                </button>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>
        </div>
    )
}
