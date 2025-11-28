import { createClient } from "@/utils/supabase/server"
import { notFound } from "next/navigation"
import { ProjectNav } from "@/components/projects/ProjectNav"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode
  // CHANGE 1: Define params as a Promise
  params: Promise<{ id: string }>
}) {
  const supabase = await createClient()

  // CHANGE 2: Await the params before using them
  const { id } = await params

  // 1. Fetch Basic Project Details
  const { data: project } = await supabase
    .from('projects')
    .select('name, contract_no, status')
    .eq('id', id) // Use the awaited 'id'
    .single()

  if (!project) {
    notFound()
  }

  return (
    <div className="flex h-full flex-col">
      {/* 1. PROJECT HEADER */}
      <div className="bg-white border-b pt-6 px-6 pb-0">
        
        {/* Breadcrumb */}
        <div className="mb-4 flex items-center text-sm text-slate-500">
           <Link href="/dashboard" className="hover:text-indigo-600">Operations</Link>
           <ChevronRight className="mx-2 h-4 w-4" />
           <span className="font-semibold text-slate-900 truncate max-w-xs">{project.name}</span>
        </div>

        {/* Title */}
        <div className="mb-6 flex items-start justify-between">
           <div>
              <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
              <p className="font-mono text-sm text-slate-500 mt-1">{project.contract_no}</p>
           </div>
           <Badge variant={project.status === 'active' ? 'default' : 'secondary'} className="uppercase">
             {project.status}
           </Badge>
        </div>

        {/* 2. NAVIGATION TABS */}
        <ProjectNav projectId={id} />
      </div>

      {/* 3. CONTENT */}
      <div className="flex-1 bg-slate-50 p-6">
        {children}
      </div>
    </div>
  )
}