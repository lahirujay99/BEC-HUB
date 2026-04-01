import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { ProjectNav } from "@/components/projects/ProjectNav"
import { requireProjectAccess } from "@/lib/auth-check"
import { addSentryTag } from "@/lib/sentry-utils"

import Link from "next/link"
import {
  ChevronRight,
  MapPin,
  Calendar,
  Banknote,
  Building2,
  Zap
} from "lucide-react"
import { format, parseISO, addDays } from "date-fns"

// Format currency
const formatLKR = (amount: number) => {
  if (amount >= 1000000) {
    return `Rs. ${(amount / 1000000).toFixed(1)}M`
  }
  return `Rs. ${amount.toLocaleString()}`
}

// Get status config
const getStatusConfig = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'active':
    case 'in_progress':
      return {
        bg: 'bg-emerald-500',
        text: 'text-emerald-50',
        ring: 'ring-emerald-400/30',
        icon: Zap,
        pulse: true
      }
    case 'completed':
      return {
        bg: 'bg-indigo-500',
        text: 'text-indigo-50',
        ring: 'ring-indigo-400/30',
        icon: Building2,
        pulse: false
      }
    case 'pending':
    case 'suspended':
      return {
        bg: 'bg-amber-500',
        text: 'text-amber-50',
        ring: 'ring-amber-400/30',
        icon: Calendar,
        pulse: false
      }
    default:
      return {
        bg: 'bg-slate-500',
        text: 'text-slate-50',
        ring: 'ring-slate-400/30',
        icon: Building2,
        pulse: false
      }
  }
}

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const supabase = await createClient()
  const { id } = await params

  // Enforce Auditor Silo Security Check
  await requireProjectAccess(id)

  // Attach Project Context to Sentry Errors
  addSentryTag('project_id', id)

  const { data: project } = await supabase
    .from('projects')
    .select('name, contract_no, status, location, contract_value, award_date, duration_days')
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  const { data: { user } } = await supabase.auth.getUser()
  let isAuditor = false
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    isAuditor = profile?.role === 'auditor'
  }

  if (!project) {
    notFound()
  }

  const statusConfig = getStatusConfig(project.status)
  const StatusIcon = statusConfig.icon

  // Calculate target date
  const targetDate = project.award_date && project.duration_days
    ? addDays(parseISO(project.award_date), project.duration_days)
    : null

  // Generate initials for the project avatar
  const initials = project.name
    .split(' ')
    .filter((w: string) => w.length > 2)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase() || 'P'

  return (
    <div className="flex h-full flex-col">
      {/* PROJECT HEADER */}
      <div className="bg-gradient-to-b from-slate-50/80 to-white border-b border-slate-200/80 shadow-sm">
        <div className="pt-5 px-4 md:px-6 lg:px-8 pb-0">
          {/* Breadcrumb */}
          <div className="mb-4 flex items-center text-sm">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-all duration-200 text-xs font-medium"
            >
              <Building2 className="h-3 w-3" />
              Operations
            </Link>
            <ChevronRight className="mx-2 h-3.5 w-3.5 text-slate-300" />
            <span className="font-medium text-slate-700 truncate max-w-sm text-xs">
              {project.name.length > 50 ? project.name.substring(0, 50) + '…' : project.name}
            </span>
          </div>

          {/* Main Header Row */}
          <div className="mb-5 flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
            {/* Project Icon — Monogram Avatar */}
            <div className="hidden sm:flex shrink-0 h-14 w-14 rounded-2xl items-center justify-center bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/20 ring-2 ring-white">
              <span className="text-lg font-bold text-white tracking-tight">{initials}</span>
            </div>

            {/* Title & Contract */}
            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4">
                <div className="min-w-0 pr-2">
                  <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 leading-tight mb-1 break-words">
                    {project.name}
                  </h1>
                  <p className="font-mono text-xs text-slate-400 tracking-tight">
                    {project.contract_no}
                  </p>
                </div>

                {/* Status Badge */}
                <div className={`
                  shrink-0 flex items-center gap-2 px-3.5 py-1.5 rounded-full
                  ${statusConfig.bg} ${statusConfig.text}
                  shadow-md ring-2 ${statusConfig.ring}
                  font-semibold text-xs uppercase tracking-wide
                  self-start
                `}>
                  {statusConfig.pulse && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                    </span>
                  )}
                  <StatusIcon className="h-3.5 w-3.5" />
                  {project.status}
                </div>
              </div>

              {/* Key Metrics Strip */}
              <div className="mt-3 flex flex-wrap items-center gap-y-2 text-sm">
                {project.location && (
                  <div className="flex items-center gap-1.5 text-slate-600 pr-4 mr-4 border-r border-slate-200 last:border-r-0 last:mr-0 last:pr-0">
                    <div className="p-1 rounded-md bg-slate-100">
                      <MapPin className="h-3 w-3 text-slate-500" />
                    </div>
                    <span className="text-xs font-medium">{project.location}</span>
                  </div>
                )}

                {targetDate && (
                  <div className="flex items-center gap-1.5 text-slate-600 pr-4 mr-4 border-r border-slate-200 last:border-r-0 last:mr-0 last:pr-0">
                    <div className="p-1 rounded-md bg-amber-50">
                      <Calendar className="h-3 w-3 text-amber-600" />
                    </div>
                    <span className="text-xs">
                      Target: <span className="font-semibold text-slate-700">
                        {format(targetDate, 'MMM dd, yyyy')}
                      </span>
                    </span>
                  </div>
                )}

                {project.contract_value && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <div className="p-1 rounded-md bg-emerald-50">
                      <Banknote className="h-3 w-3 text-emerald-600" />
                    </div>
                    <span className="text-xs">
                      Value: <span className="font-semibold text-emerald-700">
                        {formatLKR(Number(project.contract_value))}
                      </span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <ProjectNav projectId={id} isAuditor={isAuditor} />
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-[#EDF0F7] p-4 md:p-6 lg:p-8">
        {children}
      </div>
    </div>
  )
}