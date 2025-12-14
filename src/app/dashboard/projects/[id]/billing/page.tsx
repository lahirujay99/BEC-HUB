import { createClient } from "@/utils/supabase/server"
import { NewBillDialog } from "@/components/billing/NewBillDialog"
import { UpdateStatusDialog } from "@/components/billing/UpdateStatusDialog"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  approved: "bg-amber-100 text-amber-700 border-amber-200",
  paid: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700",
}

export default async function BillingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: bills } = await supabase
    .from('bill_requests')
    .select('*')
    .eq('project_id', id)
    .order('created_at', { ascending: false })

  const totalRevenue = bills
    ?.filter(b => b.status === 'paid' && b.certified_amount)
    .reduce((acc, curr) => acc + Number(curr.certified_amount), 0) || 0

  const totalPending = bills
    ?.filter(b => b.status === 'submitted')
    .reduce((acc, curr) => acc + Number(curr.total_amount), 0) || 0

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-slate-900">Revenue & Billing</h2>
           <p className="text-slate-500">Track invoices sent to National Waterboard.</p>
        </div>
        <NewBillDialog projectId={id} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
         <Card className="bg-green-50/50 border-green-100">
           <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-green-800">Total Cash In (Paid)</CardTitle></CardHeader>
           <CardContent><div className="text-2xl font-bold text-green-700">{totalRevenue.toLocaleString()} LKR</div></CardContent>
         </Card>
         <Card>
           <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-slate-500">Pending Requests</CardTitle></CardHeader>
           <CardContent><div className="text-2xl font-bold text-slate-700">{totalPending.toLocaleString()} LKR</div></CardContent>
         </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference No</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Requested</TableHead>
                <TableHead className="text-right">Certified / Paid</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bills?.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell className="font-mono font-medium">{bill.bill_ref_no}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusStyles[bill.status] || statusStyles.draft}>
                       {bill.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">{Number(bill.total_amount).toLocaleString()}</TableCell>
                  <TableCell className="text-right font-bold text-slate-900">
                    {bill.certified_amount ? Number(bill.certified_amount).toLocaleString() : '-'}
                  </TableCell>
                  <TableCell className="text-slate-500 text-xs max-w-[200px] truncate">{bill.description}</TableCell>
                  <TableCell>
                    <UpdateStatusDialog bill={bill} projectId={id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

    </div>
  )
}