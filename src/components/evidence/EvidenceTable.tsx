'use client'

// import { useState } from "react" removed

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, FileText, CheckCircle2, Clock } from "lucide-react"
import { format } from "date-fns"

// Category Badge Color Map
const categoryStyles: Record<string, string> = {
  // Mandatory
  ssr: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  boq_ewo: "bg-amber-100 text-amber-700 hover:bg-amber-100",
  ipc_bill: "bg-indigo-100 text-indigo-700 hover:bg-indigo-100",
  drawing: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  handover_map: "bg-purple-100 text-purple-700 hover:bg-purple-100",
  // Standard
  correspondence: "bg-cyan-100 text-cyan-700 hover:bg-cyan-100",
  site_instruction: "bg-orange-100 text-orange-700 hover:bg-orange-100",
  submittal: "bg-teal-100 text-teal-700 hover:bg-teal-100",
  quality_report: "bg-pink-100 text-pink-700 hover:bg-pink-100",
  progress_report: "bg-rose-100 text-rose-700 hover:bg-rose-100",
  // Legacy
  letter_in: "bg-cyan-100 text-cyan-700 hover:bg-cyan-100",
  letter_out: "bg-indigo-100 text-indigo-700 hover:bg-indigo-100",
  bill_submitted: "bg-amber-100 text-amber-700 hover:bg-amber-100",
  bill_certified: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
  supply_bill: "bg-orange-100 text-orange-700 hover:bg-orange-100",
  boq_original: "bg-cyan-100 text-cyan-700 hover:bg-cyan-100",
  testing_report: "bg-pink-100 text-pink-700 hover:bg-pink-100",
  // Default
  default: "bg-slate-100 text-slate-700 hover:bg-slate-100"
}

// Format category name for display
const formatCategory = (cat: string) => {
  switch (cat) {
    case 'ssr': return 'SSR'
    case 'boq_ewo': return 'EWO'
    case 'ipc_bill': return 'IPC'
    default: return cat.replace(/_/g, ' ')
  }
}

export function EvidenceTable({ docs }: { docs: { id: string; category: string; doc_date: string; file_url: string; name: string; reference_no?: string; description?: string; status?: string; certified_file_url?: string }[] }) {
  // Internal search removed in favor of parent component filtering
  // const filteredDocs = docs (passed as prop)


  return (
    <div className="space-y-4">
      {/* Search Bar */}
      {/* Search Bar Removed */}

      {/* Table */}
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Document Details</TableHead>
              <TableHead>Ref No</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Doc Date</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {docs.length > 0 ? (
              docs.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <Badge className={categoryStyles[doc.category] || categoryStyles.default} variant="secondary">
                      {formatCategory(doc.category)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-900">{doc.name}</span>
                      <span className="text-xs text-slate-500 truncate max-w-[200px]">{doc.description}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{doc.reference_no || "-"}</TableCell>
                  <TableCell>
                    {doc.status === 'certified' ? (
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-none flex items-center gap-1 w-fit text-xs">
                        <CheckCircle2 className="h-3 w-3" /> Certified
                      </Badge>
                    ) : doc.status === 'rejected' ? (
                      <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-none w-fit text-xs">
                        Rejected
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-none flex items-center gap-1 w-fit text-xs">
                        <Clock className="h-3 w-3" /> Submitted
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    {format(new Date(doc.doc_date), 'MMM dd, yyyy')}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant={doc.status === 'certified' ? 'outline' : 'ghost'} className={doc.status === 'certified' ? 'h-8 text-xs' : ''}>
                          <Download className="h-4 w-4 mr-2" /> Original
                        </Button>
                      </a>
                      {doc.status === 'certified' && doc.certified_file_url && (
                        <a href={doc.certified_file_url} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" className="h-8 bg-emerald-600 hover:bg-emerald-700 text-xs text-white">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Certified
                          </Button>
                        </a>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500">
                    <FileText className="h-6 w-6 mb-2 text-slate-300" />
                    <p>No documents found.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}