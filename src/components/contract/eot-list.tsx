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
      case 'draft': return <Badge variant="outline" className="badge-neutral">Draft</Badge>
      case 'submitted': return <Badge className="badge-info">Submitted</Badge>
      case 'under_review': return <Badge className="badge-warning">Under Review</Badge>
      case 'awaiting_ceo': return <Badge className="badge-warning">Awaiting CEO</Badge>
      case 'approved': return <Badge className="badge-success">Approved</Badge>
      case 'rejected': return <Badge className="badge-danger">Rejected</Badge>
      case 'withdrawn': return <Badge className="badge-neutral">Withdrawn</Badge>
      default: return <Badge variant="outline">{status}</Badge>
    }
  }

  const getReasonBadge = (reason: string) => {
    const colors: Record<string, string> = {
      weather: "badge-info",
      force_majeure: "badge-danger",
      employer_delay: "badge-warning",
      variation_impact: "badge-info",
      authority_delay: "badge-warning",
      material_shortage: "badge-danger",
      other: "badge-neutral"
    }
    return <Badge variant="outline" className={`${colors[reason] || "badge-neutral"} text-[10px] uppercase font-bold tracking-tight px-1.5 py-0`}>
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
            <Clock className="w-5 h-5 text-warning" />
            Extension of Time Ledger
            <Badge variant="secondary" className="ml-2 bg-slate-100 text-slate-500 font-normal">
              {extensions.length}
            </Badge>
          </CardTitle>
          <p className="text-xs text-slate-500">Record of all formal EOT requests and approvals.</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Approved Extension</p>
          <p className="text-2xl font-black text-success">{totalApproved} <span className="text-sm font-normal text-slate-500">Days</span></p>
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
                  <TableHead className="text-center text-success">Approved</TableHead>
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
                    <TableCell className="text-center font-black text-success">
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
                                <Send className="w-3.5 h-3.5 mr-2 text-primary" /> Submit Request
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600" onClick={() => handleAction('delete', e.id)}>
                                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Draft
                              </DropdownMenuItem>
                            </>
                          )}
                          {(e.status === 'submitted' || e.status === 'under_review') && (
                            <>
                                {userRole === 'super_admin' && (
                                    <DropdownMenuItem onClick={() => handleAction('escalate', e.id)} className="text-primary">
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
                                        <CheckCircle className="w-3.5 h-3.5 mr-2 text-success" /> Approve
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
                                    <CheckCircle className="w-3.5 h-3.5 mr-2 text-success" /> Approve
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
            <DialogTitle className="text-success">Approve Extension</DialogTitle>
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
                className="bg-success hover:bg-success/90 text-white"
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
            <DialogTitle className="text-destructive">Reject Extension</DialogTitle>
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
