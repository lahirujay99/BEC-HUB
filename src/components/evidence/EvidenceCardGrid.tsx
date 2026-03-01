import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, FileText, CheckCircle2 } from "lucide-react"
import { format } from "date-fns"

// Reusing styles from EvidenceTable for consistency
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

export function EvidenceCardGrid({ docs }: { docs: { id: string; category: string; doc_date: string; file_url: string; name: string; reference_no?: string; description?: string; status?: string; certified_file_url?: string }[] }) {
    if (docs.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-slate-500 border rounded-md border-dashed bg-slate-50/50">
                <FileText className="h-10 w-10 mb-3 text-slate-300" />
                <p>No documents found matching your filters.</p>
            </div>
        )
    }

    // Helper to check for image extensions (naive check for UI purposes)
    const isImage = (url: string) => {
        if (!url) return false
        const ext = url.split('.').pop()?.toLowerCase()
        return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {docs.map((doc) => {
                const isImg = isImage(doc.file_url)
                return (
                    <Card key={doc.id} className="group overflow-hidden hover:shadow-md transition-all duration-200 border-slate-200">
                        {/* Preview/Icon Area */}
                        <div className="aspect-video bg-slate-100 flex items-center justify-center border-b relative overflow-hidden">
                            {isImg ? (
                                // In a real app we'd use Next.js Image with a proxy/loader, but here we use the raw URL if accessible
                                // or a placeholder. Assuming file_url is accessible.
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                    src={doc.file_url}
                                    alt={doc.name}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    loading="lazy"
                                />
                            ) : (
                                <FileText className="h-12 w-12 text-slate-300 group-hover:text-slate-400 transition-colors" />
                            )}

                            <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                                {doc.status === 'certified' && (
                                    <Badge className="bg-emerald-500 text-white shadow-sm border-0 text-[10px] px-1.5 py-0">
                                        <CheckCircle2 className="h-2 w-2 mr-1" /> Certified
                                    </Badge>
                                )}
                                <Badge className={`${categoryStyles[doc.category] || categoryStyles.default} shadow-sm border-0 text-[10px] px-1.5 py-0`} variant="secondary">
                                    {formatCategory(doc.category)}
                                </Badge>
                            </div>
                        </div>

                        <CardContent className="p-3">
                            <div className="mb-2">
                                <h3 className="font-semibold text-slate-900 truncate leading-tight text-sm" title={doc.name}>{doc.name}</h3>
                                <p className="text-[10px] text-slate-500 truncate mt-0.5" title={doc.description}>{doc.description || "No description"}</p>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
                                <span className="font-mono">{doc.reference_no || "-"}</span>
                                <span>{format(new Date(doc.doc_date), 'MMM dd, yyyy')}</span>
                            </div>
                        </CardContent>

                        <div className="px-3 pb-3 space-y-1.5">
                            <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="block w-full">
                                <Button size="sm" variant={doc.status === 'certified' ? 'ghost' : 'outline'} className="w-full h-7 text-xs hover:bg-slate-50 hover:text-slate-900 border-slate-200">
                                    <Download className="h-3 w-3 mr-1.5" /> {doc.status === 'certified' ? 'Original Form' : 'Download'}
                                </Button>
                            </a>
                            {doc.status === 'certified' && doc.certified_file_url && (
                                <a href={doc.certified_file_url} target="_blank" rel="noopener noreferrer" className="block w-full">
                                    <Button size="sm" className="w-full h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
                                        <CheckCircle2 className="h-3 w-3 mr-1.5" /> Certified Copy
                                    </Button>
                                </a>
                            )}
                        </div>
                    </Card>
                )
            })}
        </div>
    )
}
