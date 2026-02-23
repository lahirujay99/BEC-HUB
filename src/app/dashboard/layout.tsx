import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { redirect } from "next/navigation"
import { createClient } from "@/utils/supabase/server"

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
    .select('*')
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
      <Sidebar role={profile?.role} />

      {/* CONTENT AREA: Takes remaining width */}
      <div className="flex flex-1 flex-col h-full overflow-hidden">

        {/* TOP HEADER: Static height */}
        <Header
          user={user}
          profile={profile}
          onSignOut={signOut}
        />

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
