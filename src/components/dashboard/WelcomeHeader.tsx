import Link from "next/link"
import { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Users, FileText, LayoutTemplate } from "lucide-react"

interface WelcomeHeaderProps {
    firstName: string
    role?: string
    children?: ReactNode
}

export function WelcomeHeader({ firstName, role, children }: WelcomeHeaderProps) {
    // Get current time in Sri Lanka
    const now = new Date();
    
    // Determine greeting based on Sri Lankan time
    const hour = parseInt(
        new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            hourCycle: "h23",
            timeZone: "Asia/Colombo",
        }).format(now)
    );
    
    let greeting = "Good Evening"
    if (hour < 12) greeting = "Good Morning"
    else if (hour < 18) greeting = "Good Afternoon"

    // Format current date for Sri Lanka
    const today = now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "Asia/Colombo",
    })

    return (
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1">
                <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">{today}</p>
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    {greeting}, <span className="text-primary">{firstName}</span> 👋
                </h2>
                <p className="text-slate-500 mt-2 text-base">
                    Here's what's happening in your {role === 'editor' ? 'operations center' : 'dashboard'} today.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Link href="/dashboard/projects">
                    <Button variant="outline" className="bg-white border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-all gap-2 hidden sm:flex">
                        <LayoutTemplate className="h-4 w-4 text-slate-500" />
                        <span>All Projects</span>
                    </Button>
                </Link>
                <Link href="/dashboard/documents">
                    <Button variant="outline" className="bg-white border-slate-200 hover:bg-warning/10 hover:text-warning hover:border-warning/30 transition-all gap-2 hidden sm:flex">
                        <FileText className="h-4 w-4 text-warning" />
                        <span>Documents</span>
                    </Button>
                </Link>
                <Link href="/dashboard/hr">
                    <Button variant="outline" className="bg-white border-slate-200 hover:bg-success/10 hover:text-success hover:border-success/30 transition-all gap-2 hidden lg:flex">
                        <Users className="h-4 w-4 text-success" />
                        <span>Directory</span>
                    </Button>
                </Link>
                {/* Render extra actions like NewProjectDialog here */}
                {children}
            </div>
        </div>
    )
}
