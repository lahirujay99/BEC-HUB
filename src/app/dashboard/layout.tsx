import { Sidebar } from "@/components/layout/Sidebar"
import { redirect } from "next/navigation"
import { createClient } from "@/utils/supabase/server"
import { LogOut, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // 1. Secure Access Check
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  // Helper for Logout (server action)
  async function signOut() {
    'use server'
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect('/login')
  }

  return (
    // PARENT: Locked to screen height
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">

      {/* SIDEBAR: Static width */}
      <Sidebar />

      {/* CONTENT AREA: Takes remaining width */}
      <div className="flex flex-1 flex-col h-full overflow-hidden">

        {/* TOP HEADER: Static height */}
        <header className="flex h-14 flex-none items-center justify-between border-b bg-white px-6 shadow-sm z-10">
          <div className="font-semibold text-slate-800">Welcome back</div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end mr-2">
              <span className="text-sm font-medium text-slate-900">{profile?.full_name || 'User'}</span>
              <span className="text-xs text-slate-500">{user.email}</span>
            </div>

            <Link href="/dashboard/profile">
              <Button variant="ghost" size="icon" title="My Profile">
                <User className="h-4 w-4 text-slate-500" />
              </Button>
            </Link>

            <form action={signOut}>
              <Button variant="ghost" size="icon" title="Sign Out">
                <LogOut className="h-4 w-4 text-slate-500" />
              </Button>
            </form>
          </div>
        </header>

        {/* SCROLLABLE MAIN: The only thing that scrolls */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
          <div className="mx-auto max-w-6xl space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}