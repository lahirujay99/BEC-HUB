'use client'

import { usePathname } from "next/navigation"
import Link from "next/link"
import {
    Search,
    Bell,
    ChevronRight,
    User,
    Settings,
    LogOut,
    Menu,
    Home
} from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"

export function Header({
    user,
    profile,
    onSignOut
}: {
    user: any
    profile: any
    onSignOut: () => void
}) {
    const pathname = usePathname()

    // Generate Breadcrumbs
    const pathSegments = pathname.split('/').filter(Boolean)
    const breadcrumbs = pathSegments.map((segment, index) => {
        const href = `/${pathSegments.slice(0, index + 1).join('/')}`
        const label = segment.charAt(0).toUpperCase() + segment.slice(1)
        const isLast = index === pathSegments.length - 1

        return { label, href, isLast }
    })

    const initials = profile?.full_name?.slice(0, 2).toUpperCase() || 'U'

    return (
        <header className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md">
            <div className="flex h-16 items-center justify-between px-6">

                {/* LEFT: Breadcrumbs */}
                <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Link href="/dashboard" className="hover:text-slate-900 transition-colors">
                        <Home className="h-4 w-4" />
                    </Link>
                    {breadcrumbs.map((crumb, i) => (
                        <div key={crumb.href} className="flex items-center gap-2">
                            <ChevronRight className="h-4 w-4 text-slate-300" />
                            <Link
                                href={crumb.href}
                                className={cn(
                                    "hover:text-slate-900 transition-colors capitalize",
                                    crumb.isLast && "font-semibold text-slate-900 pointer-events-none"
                                )}
                            >
                                {crumb.label}
                            </Link>
                        </div>
                    ))}
                </div>

                {/* CENTER: Search Bar */}
                <div className="hidden md:flex flex-1 max-w-md mx-8">
                    <div className="relative w-full group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                        <Input
                            placeholder="Search anything... (Cmd + K)"
                            className="w-full pl-10 bg-slate-50 border-slate-200 focus:bg-white transition-all shadow-none focus:ring-1 focus:ring-indigo-100"
                        />
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 border border-slate-200 rounded bg-white text-[10px] text-slate-400 font-mono hidden lg:block">
                            ⌘K
                        </div>
                    </div>
                </div>

                {/* RIGHT: Actions & Profile */}
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" className="relative text-slate-500 hover:text-slate-900">
                        <Bell className="h-5 w-5" />
                        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                    </Button>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="relative h-9 flex items-center gap-2 px-2 hover:bg-slate-50 rounded-full transition-colors">
                                <Avatar className="h-8 w-8 border border-slate-200">
                                    <AvatarImage src={profile?.avatar_url} />
                                    <AvatarFallback className="bg-indigo-50 text-indigo-700 text-xs font-bold">
                                        {initials}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="hidden lg:flex flex-col items-start text-left">
                                    <span className="text-sm font-medium text-slate-900 leading-none mb-1">
                                        {profile?.full_name?.split(' ')[0] || 'User'}
                                    </span>
                                    <span className="text-[10px] text-slate-500 capitalize leading-none">
                                        {profile?.role || 'Member'}
                                    </span>
                                </div>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 mt-2 shadow-lg border-slate-200">
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none">{profile?.full_name}</p>
                                    <p className="text-xs leading-none text-slate-500">{user.email}</p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link href="/dashboard/profile" className="flex items-center gap-2 cursor-pointer">
                                    <User className="h-4 w-4" />
                                    <span>Personal Profile</span>
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="flex items-center gap-2 cursor-pointer">
                                <Settings className="h-4 w-4" />
                                <span>Settings</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                className="flex items-center gap-2 text-red-600 focus:text-red-600 cursor-pointer"
                                onClick={() => onSignOut()}
                            >
                                <LogOut className="h-4 w-4" />
                                <span>Sign out</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

            </div>
        </header>
    )
}

// Helper for classNames (if not importing from utils)
function cn(...classes: any[]) {
    return classes.filter(Boolean).join(' ')
}
