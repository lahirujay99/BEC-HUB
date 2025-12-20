import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { ProjectNav } from "@/components/projects/ProjectNav"
import { Badge } from "@/components/ui/badge"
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
    case 'on_hold':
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

  // Fetch Extended Project Details
  const { data: project } = await supabase
    .from('projects')
    .select('name, contract_no, status, location, contract_value, award_date, duration_days')
    .eq('id', id)
    .single()

  if (!project) {
    notFound()
  }

  const statusConfig = getStatusConfig(project.status)
  const StatusIcon = statusConfig.icon

  // Calculate target date
  const targetDate = project.award_date && project.duration_days
    ? addDays(parseISO(project.award_date), project.duration_days)
    : null

  return (
    <div className="flex h-full flex-col">
      {/* PROJECT HEADER */}
      <div className="bg-white border-b">
        {/* Content */}
        <div className="pt-6 px-6 pb-0">
          {/* Breadcrumb */}
          <div className="mb-4 flex items-center text-sm">
            <Link
              href="/dashboard"
              className="text-slate-500 hover:text-indigo-600 transition-colors flex items-center gap-1"
            >
              <Building2 className="h-3.5 w-3.5" />
              Operations
            </Link>
            <ChevronRight className="mx-2 h-4 w-4 text-slate-300" />
            <span className="font-medium text-slate-700 truncate max-w-sm">
              {project.name.length > 50 ? project.name.substring(0, 50) + '...' : project.name}
            </span>
          </div>

          {/* Main Header Row */}
          <div className="mb-5 flex items-start gap-5">
            {/* Project Icon */}
            <div className={`
              hidden sm:flex shrink-0 h-16 w-16 rounded-2xl items-center justify-center
              bg-gradient-to-br from-indigo-500 to-indigo-600 
              shadow-lg shadow-indigo-500/25
              ring-4 ring-white
            `}>
              <Building2 className="h-8 w-8 text-white" />
            </div>

            {/* Title & Contract */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-slate-900 leading-tight mb-1.5">
                    {project.name}
                  </h1>
                  <p className="font-mono text-sm text-slate-500 tracking-tight">
                    {project.contract_no}
                  </p>
                </div>

                {/* Enhanced Status Badge */}
                <div className={`
                  shrink-0 flex items-center gap-2 px-4 py-2 rounded-full
                  ${statusConfig.bg} ${statusConfig.text}
                  shadow-lg ring-4 ${statusConfig.ring}
                  font-semibold text-sm uppercase tracking-wide
                `}>
                  {statusConfig.pulse && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
                    </span>
                  )}
                  <StatusIcon className="h-4 w-4" />
                  {project.status}
                </div>
              </div>

              {/* Key Metrics Strip */}
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                {project.location && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <div className="p-1 rounded-md bg-slate-100">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <span>{project.location}</span>
                  </div>
                )}

                {targetDate && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <div className="p-1 rounded-md bg-amber-50">
                      <Calendar className="h-3.5 w-3.5 text-amber-600" />
                    </div>
                    <span>
                      Target: <span className="font-semibold text-slate-700">
                        {format(targetDate, 'MMM dd, yyyy')}
                      </span>
                    </span>
                  </div>
                )}

                {project.contract_value && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <div className="p-1 rounded-md bg-emerald-50">
                      <Banknote className="h-3.5 w-3.5 text-emerald-600" />
                    </div>
                    <span>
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
          <ProjectNav projectId={id} />
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-slate-50 p-6">
        {children}
      </div>
    </div>
  )
}