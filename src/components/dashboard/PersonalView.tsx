import { createClient } from "@/utils/supabase/server"

import { Badge } from "@/components/ui/badge"
import { Banknote, User, TrendingUp, Calendar } from "lucide-react"

export async function PersonalView({ userId, role }: { userId: string, role?: string }) {
  const supabase = await createClient()

  // 1. Fetch My Profile (for Name/Role)
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', userId)
    .single()

  // 2. Fetch MY Advances (RLS will strictly filter this to own records only)
  const { data: advances } = await supabase
    .from('salary_advances')
    .select('*')
    .order('created_at', { ascending: false })

  const totalTaken = advances?.reduce((acc, curr) => acc + Number(curr.amount), 0) || 0
  const advanceCount = advances?.length || 0

  return (
    <div className="space-y-8">

      {/* Welcome Header */}
      <div className="glass-card rounded-2xl p-6 animate-fade-in-up">
        <div className="flex items-center gap-5">
          <div className="gradient-indigo p-4 rounded-2xl shadow-lg shadow-indigo-500/30">
            <User className="h-8 w-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Welcome back, {profile?.full_name?.split(' ')[0] || "Employee"}!
            </h2>
            <p className="text-slate-500 mt-1">Here&apos;s your personal dashboard overview</p>
            <Badge variant="outline" className="mt-2 capitalize text-indigo-600 border-indigo-200 bg-indigo-50">
              {profile?.role} Account
            </Badge>
          </div>
        </div>
      </div>

      {/* Summary Stats - Hidden for Auditors */}
      {role !== 'auditor' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass-card relative overflow-hidden rounded-2xl p-6 hover-elevate stat-accent-indigo animate-fade-in-up-delay-1">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-500">Total Advances Taken</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl icon-bg-indigo">
                <Banknote className="h-5 w-5" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900">{totalTaken.toLocaleString()} LKR</div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-slate-500 mt-2">
              <TrendingUp className="h-4 w-4" />
              <span>From {advanceCount} transactions</span>
            </div>
          </div>

          <div className="glass-card relative overflow-hidden rounded-2xl p-6 hover-elevate stat-accent-emerald animate-fade-in-up-delay-2">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-500">Recent Activity</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl icon-bg-emerald">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900">{advanceCount}</div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 mt-2">
              <span>↑</span>
              <span>Total records</span>
            </div>
          </div>
        </div>
      )}

      {/* The History Table - Hidden for Auditors */}
      {role !== 'auditor' ? (
        <div className="glass-card-solid rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-slate-900">My Payment History</h3>
            <span className="text-sm text-indigo-600 font-medium cursor-pointer hover:underline">
              See All
            </span>
          </div>

          {advances && advances.length > 0 ? (
            <div className="space-y-3">
              {advances.map((adv) => (
                <div
                  key={adv.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-all duration-200"
                >
                  <div>
                    <div className="text-lg font-bold text-slate-900">{Number(adv.amount).toLocaleString()} LKR</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {new Date(adv.created_at).toLocaleDateString(undefined, {
                        weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                    {adv.notes && (
                      <div className="text-xs text-slate-400 mt-1 italic">Note: {adv.notes}</div>
                    )}
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold">
                    Approved
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border-2 border-dashed rounded-xl bg-slate-50">
              <div className="text-4xl mb-3">💰</div>
              <p className="text-slate-500 font-medium">No advances recorded yet</p>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-card-solid rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <Calendar className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Guest Access</h3>
          <p className="text-slate-500 max-w-md">
            You are logged in as an Auditor. Please navigate to the <strong>Projects</strong> tab in the sidebar to view your assigned contracts and access project documents.
          </p>
        </div>
      )}

    </div>
  )
}