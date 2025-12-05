import { createClient } from "@/utils/supabase/server"
import { AddStockDialog } from "@/components/inventory/AddStockDialog"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Package, AlertTriangle } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default async function InventoryPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch Inventory sorted by name
  const { data: inventory } = await supabase
    .from('inventory')
    .select('*')
    .eq('project_id', id)
    .order('item_name')

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-slate-900">Project Inventory</h2>
           <p className="text-slate-500">Live track of on-site materials.</p>
        </div>
        <AddStockDialog projectId={id} />
      </div>

      <Card>
        <CardHeader>
           <CardTitle className="text-lg">Current Stock Levels</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
               <TableRow>
                 <TableHead>Status</TableHead>
                 <TableHead>Item Name</TableHead>
                 <TableHead className="text-right">Quantity</TableHead>
                 <TableHead className="text-right">Unit</TableHead>
                 <TableHead className="text-right">Reorder Limit</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
              {inventory && inventory.length > 0 ? (
                inventory.map((item) => {
                   const isLow = Number(item.quantity_in_stock) <= Number(item.reorder_level)
                   return (
                     <TableRow key={item.id}>
                       <TableCell>
                          {isLow ? (
                            <Badge variant="destructive" className="flex w-fit gap-1 items-center">
                              <AlertTriangle className="h-3 w-3" /> Low
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                              In Stock
                            </Badge>
                          )}
                       </TableCell>
                       <TableCell className="font-medium">{item.item_name}</TableCell>
                       <TableCell className={`text-right font-bold text-lg ${isLow ? 'text-red-600' : 'text-slate-800'}`}>
                          {item.quantity_in_stock}
                       </TableCell>
                       <TableCell className="text-right text-slate-500 capitalize">{item.unit}</TableCell>
                       <TableCell className="text-right font-mono text-xs text-slate-400">
                          {`< ${item.reorder_level}`}
                       </TableCell>
                     </TableRow>
                   )
                })
              ) : (
                <TableRow>
                   <TableCell colSpan={5} className="h-24 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                         <Package className="h-6 w-6 text-slate-300" />
                         No materials in stock. Receive materials to start.
                      </div>
                   </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}