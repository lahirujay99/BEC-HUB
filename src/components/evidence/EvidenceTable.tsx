'use client'

import { useState } from "react"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, Search, FileText } from "lucide-react"
import { format } from "date-fns"

// Category Badge Color Map
const categoryStyles: Record<string, string> = {
  letter_in: "bg-blue-100 text-blue-700 hover:bg-blue-100",
  letter_out: "bg-indigo-100 text-indigo-700 hover:bg-indigo-100",
  bill_submitted: "bg-amber-100 text-amber-700 hover:bg-amber-100",
  bill_certified: "bg-green-100 text-green-700 hover:bg-green-100",
  handover_map: "bg-purple-100 text-purple-700 hover:bg-purple-100",
  default: "bg-slate-100 text-slate-700 hover:bg-slate-100"
}

export function EvidenceTable({ docs }: { docs: any[] }) {
  const [search, setSearch] = useState("")

  // Simple client-side search
  const filteredDocs = docs.filter(doc => {
     const term = search.toLowerCase()
     return (
       doc.name.toLowerCase().includes(term) || 
       doc.category.toLowerCase().includes(term) ||
       doc.reference_no?.toLowerCase().includes(term)
     )
  })

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
           <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
           <Input 
             placeholder="Search by name, ref, or type..." 
             className="pl-9"
             value={search}
             onChange={(e) => setSearch(e.target.value)}
           />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Document Details</TableHead>
              <TableHead>Ref No</TableHead>
              <TableHead>Doc Date</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDocs.length > 0 ? (
              filteredDocs.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <Badge className={categoryStyles[doc.category] || categoryStyles.default} variant="secondary">
                      {doc.category.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                     <div className="flex flex-col">
                       <span className="font-medium text-slate-900">{doc.name}</span>
                       <span className="text-xs text-slate-500 truncate max-w-[200px]">{doc.description}</span>
                     </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{doc.reference_no || "-"}</TableCell>
                  <TableCell className="text-sm">
                     {format(new Date(doc.doc_date), 'MMM dd, yyyy')}
                  </TableCell>
                  <TableCell className="text-right">
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" variant="ghost">
                        <Download className="h-4 w-4 mr-2" /> Download
                      </Button>
                    </a>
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