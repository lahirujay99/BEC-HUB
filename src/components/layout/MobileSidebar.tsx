'use client'

import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { SidebarContent } from './SidebarContent'

export function MobileSidebar({ role }: { role?: string }) {
    const [open, setOpen] = useState(false)

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <button
                    className="md:hidden flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 transition-colors focus:outline-none"
                    aria-label="Open navigation menu"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-slate-900 border-r-0 flex flex-col">
                <VisuallyHidden>
                    <SheetTitle>Navigation Menu</SheetTitle>
                    <SheetDescription>Main navigation links for the application.</SheetDescription>
                </VisuallyHidden>
                {/* We use bg-slate-900 directly instead of gradient class on the content to ensure it matches the desktop sidebar fully */}
                <div className="flex-1 overflow-hidden flex flex-col bg-gradient-to-b from-slate-900 to-slate-800 text-white h-full">
                    <SidebarContent role={role} onNavigateAction={() => setOpen(false)} />
                </div>
            </SheetContent>
        </Sheet>
    )
}
