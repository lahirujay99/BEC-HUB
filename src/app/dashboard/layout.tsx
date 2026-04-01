import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { redirect } from "next/navigation"
import { createClient } from "@/utils/supabase/server"
import { BottomNav } from "@/components/layout/BottomNav"
import { setSentryUser, clearSentryUser } from "@/lib/sentry-utils"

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

  // 2. Attach User Context to Sentry
  setSentryUser({
    id: user.id,
    email: user.email,
    role: profile?.role
  });

  // Helper for Logout (server action)
  async function signOut() {
    'use server'
    const supabase = await createClient()
    await supabase.auth.signOut()
    clearSentryUser()
    redirect('/login')
  }

  return (
    // PARENT: Locked to screen height
    <div className="flex h-screen w-full overflow-hidden bg-[#EDF0F7]">
      {/* SIDEBAR: Static width on desktop, hidden on mobile */}
      <Sidebar role={profile?.role} />

      {/* CONTENT AREA: Takes remaining width */}
      <div className="flex flex-1 flex-col h-full overflow-hidden relative">

        {/* TOP HEADER: Static height */}
        <Header
          user={user}
          profile={profile}
          onSignOut={signOut}
        />

        {/* SCROLLABLE MAIN: The only thing that scrolls */}
        <main className="flex-1 overflow-y-auto bg-[#EDF0F7] p-3 md:p-6 pb-20 md:pb-6">
          <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* BOTTOM NAV: Mobile only fixed to bottom */}
      <BottomNav />
    </div>
  )
}
