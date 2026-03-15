"use client"

import { useState } from "react"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { 
  MoreVertical, 
  CheckCircle, 
  XCircle, 
  Send, 
  Undo, 
  Trash2, 
  FileText,
  Clock,
  ExternalLink,
  Loader2
} from "lucide-react"
import { toast } from "sonner"
import { 
  submitTimeExtensionAction, 
  approveTimeExtensionAction, 
  rejectTimeExtensionAction, 
  withdrawTimeExtensionAction, 
  deleteTimeExtensionAction,
  escalateTimeExtensionAction
} from "@/lib/actions/time-extensions"

interface EotListProps {
  extensions: any[]
  projectId: string
  userRole?: string
  currentUserId?: string
}

export function EotList({ extensions, projectId, userRole, currentUserId }: EotListProps) {
  const [selectedEot, setSelectedEot] = useState<any>(null)
  const [isApproveOpen, setIsApproveOpen] = useState(false)
  const [isRejectOpen, setIsRejectOpen] = useState(false)
  const [isActionLoading, setIsActionLoading] = useState(false)
  const [approvedDays, setApprovedDays] = useState<number>(0)
  const [rejectionReason, setRejectionReason] = useState("")

  const totalApproved = extensions
    .filter(e => e.status === 'approved')
    .reduce((sum, e) => sum + (e.approved_days || 0), 0)

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return <Badge variant="outline" className="bg-slate-100 text-slate-700">Draft</Badge>
      case 'submitted': return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200">Submitted</Badge>
      case 'under_review': return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-yellow-200">Under Review</Badge>
      case 'awaiting_ceo': return <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-purple-200">Awaiting CEO</Badge>
      case 'approved': return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">Approved</Badge>
      case 'rejected': return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">Rejected</Badge>
      case 'withdrawn': return <Badge className="bg-gray-100 text-gray-500 hover:bg-gray-100 border-gray-200">Withdrawn</Badge>
      default: return <Badge variant="outline">{status}</Badge>
    }
  }

  const getReasonBadge = (reason: string) => {
    const colors: Record<string, string> = {
      weather: "bg-blue-50 text-blue-600 border-blue-100",
      force_majeure: "bg-red-50 text-red-600 border-red-100",
      employer_delay: "bg-orange-50 text-orange-600 border-orange-100",
      variation_impact: "bg-purple-50 text-purple-600 border-purple-100",
      authority_delay: "bg-yellow-50 text-yellow-600 border-yellow-100",
      material_shortage: "bg-pink-50 text-pink-600 border-pink-100",
      other: "bg-slate-50 text-slate-600 border-slate-100"
    }
    return <Badge variant="outline" className={`${colors[reason] || "bg-slate-50"} text-[10px] uppercase font-bold tracking-tight px-1.5 py-0`}>
      {reason.replaceAll("_", " ")}
    </Badge>
  }

  const handleAction = async (action: string, id: string) => {
    setIsActionLoading(true)
    let res: any = { success: false }

    try {
      if (action === 'submit') res = await submitTimeExtensionAction(id)
      if (action === 'escalate') res = await escalateTimeExtensionAction(id)
      if (action === 'withdraw') res = await withdrawTimeExtensionAction(id)
      if (action === 'delete') res = await deleteTimeExtensionAction(id)
      
      if (res.success) {
        toast.success(`EOT request ${action}ed successfully`)
      } else {
        toast.error(res.error || `Failed to ${action} EOT request`)
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!selectedEot) return
    setIsActionLoading(true)
    const result = await approveTimeExtensionAction(selectedEot.id, { approved_days: approvedDays })
    if (result.success) {
      toast.success("EOT request approved and schedule updated.")
      setIsApproveOpen(false)
      setSelectedEot(null)
    } else {
      toast.error(result.error)
    }
    setIsActionLoading(false)
  }

  const handleReject = async () => {
    if (!selectedEot) return
    setIsActionLoading(true)
    const result = await rejectTimeExtensionAction(selectedEot.id, { rejection_reason: rejectionReason })
    if (result.success) {
      toast.success("EOT request rejected.")
      setIsRejectOpen(false)
      setSelectedEot(null)
    } else {
      toast.error(result.error)
    }
    setIsActionLoading(false)
  }

  return (
    <Card className="shadow-sm border-slate-200 mt-6 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="space-y-1">
          <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" />
            Extension of Time Ledger
            <Badge variant="secondary" className="ml-2 bg-slate-100 text-slate-500 font-normal">
              {extensions.length}
            </Badge>
          </CardTitle>
          <p className="text-xs text-slate-500">Record of all formal EOT requests and approvals.</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Approved Extension</p>
          <p className="text-2xl font-black text-emerald-600">{totalApproved} <span className="text-sm font-normal text-slate-500">Days</span></p>
        </div>
      </CardHeader>
      <CardContent>
        {extensions.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-xl">
             <Clock className="h-12 w-12 text-slate-200 mx-auto mb-4" />
             <p className="text-slate-400 text-sm italic">No time extensions recorded for this project.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-20">EOT #</TableHead>
                  <TableHead>Reason & Description</TableHead>
                  <TableHead className="text-center">Requested</TableHead>
                  <TableHead className="text-center text-emerald-700">Approved</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {extensions.map((e) => (
                  <TableRow key={e.id} className="group transition-colors">
                    <TableCell className="font-mono text-xs font-bold text-slate-500">
                      EOT-{String(e.eot_number).padStart(3, '0')}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          {getReasonBadge(e.reason_category)}
                          <span className="text-[10px] text-slate-400 font-medium">#{e.reference_no || 'No Ref'}</span>
                        </div>
                        <p className="text-sm text-slate-700 line-clamp-1 group-hover:line-clamp-none transition-all duration-300">
                          {e.description}
                        </p>
                        {e.clause_reference && (
                          <span className="text-[10px] italic text-slate-400">Ref: {e.clause_reference}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-bold text-slate-600">
                      {e.requested_days} <span className="text-[10px] font-normal text-slate-400">d</span>
                    </TableCell>
                    <TableCell className="text-center font-black text-emerald-600">
                      {e.status === 'approved' ? `${e.approved_days} d` : '-'}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(e.status)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {e.status === 'draft' && e.requested_by === currentUserId && (
                            <>
                              <DropdownMenuItem onClick={() => handleAction('submit', e.id)}>
                                <Send className="w-3.5 h-3.5 mr-2 text-blue-600" /> Submit Request
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600" onClick={() => handleAction('delete', e.id)}>
                                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Draft
                              </DropdownMenuItem>
                            </>
                          )}
                          {(e.status === 'submitted' || e.status === 'under_review') && (
                            <>
                                {userRole === 'super_admin' && (
                                    <DropdownMenuItem onClick={() => handleAction('escalate', e.id)} className="text-purple-600">
                                        Escalate to CEO
                                    </DropdownMenuItem>
                                )}
                                {(userRole === 'super_admin' || userRole === 'executive') && e.requested_by !== currentUserId && (
                                    <>
                                      <DropdownMenuItem onClick={() => { 
                                        setSelectedEot(e); 
                                        setApprovedDays(e.requested_days);
                                        setIsApproveOpen(true); 
                                      }}>
                                        <CheckCircle className="w-3.5 h-3.5 mr-2 text-emerald-600" /> Approve
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => { 
                                        setSelectedEot(e); 
                                        setRejectionReason("");
                                        setIsRejectOpen(true); 
                                      }}>
                                        <XCircle className="w-3.5 h-3.5 mr-2 text-red-600" /> Reject
                                      </DropdownMenuItem>
                                    </>
                                )}
                              {e.requested_by === currentUserId && (
                                  <DropdownMenuItem onClick={() => handleAction('withdraw', e.id)}>
                                    <Undo className="w-3.5 h-3.5 mr-2 text-slate-600" /> Withdraw
                                  </DropdownMenuItem>
                              )}
                            </>
                          )}
                          {e.status === 'awaiting_ceo' && userRole === 'executive' && (
                              <>
                                  <DropdownMenuItem onClick={() => { 
                                    setSelectedEot(e); 
                                    setApprovedDays(e.requested_days);
                                    setIsApproveOpen(true); 
                                  }}>
                                    <CheckCircle className="w-3.5 h-3.5 mr-2 text-emerald-600" /> Approve
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => { 
                                    setSelectedEot(e); 
                                    setRejectionReason("");
                                    setIsRejectOpen(true); 
                                  }}>
                                    <XCircle className="w-3.5 h-3.5 mr-2 text-red-600" /> Reject
                                  </DropdownMenuItem>
                               </>
                          )}
                          {e.evidence_url && (
                             <DropdownMenuItem asChild>
                               <a href={e.evidence_url} target="_blank" rel="noopener noreferrer">
                                 <ExternalLink className="w-3.5 h-3.5 mr-2 text-slate-600" /> View Evidence
                               </a>
                             </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => toast.info(`EOT requested by ${e.requested_by_profile?.full_name || 'System'}`)}>
                             <FileText className="w-3.5 h-3.5 mr-2 text-slate-600" /> Audit Log
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Approval Dialog */}
      <Dialog open={isApproveOpen} onOpenChange={setIsApproveOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-emerald-700">Approve Extension</DialogTitle>
            <DialogDescription>
              Specify the number of days to grant for this request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Days Approved</label>
              <Input 
                type="number" 
                value={approvedDays} 
                onChange={(e) => setApprovedDays(parseInt(e.target.value) || 0)}
              />
              <p className="text-[10px] text-slate-500">Requested: {selectedEot?.requested_days} days</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApproveOpen(false)}>Cancel</Button>
            <Button 
                disabled={isActionLoading} 
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={handleApprove}
            >
              {isActionLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirm Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-red-700">Reject Extension</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this time extension request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Rejection Reason</label>
              <Textarea 
                placeholder="Indicate why this request is being rejected..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRejectOpen(false)}>Cancel</Button>
            <Button 
                disabled={isActionLoading || !rejectionReason} 
                variant="destructive"
                onClick={handleReject}
            >
              {isActionLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
