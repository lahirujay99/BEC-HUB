'use client'

import { useState } from "react"
import { createLeaveType, updateLeaveType, deleteLeaveType } from "@/lib/actions/leave-management"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Loader2, Plus, Umbrella, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"

type LeaveType = { id: string, name: string, color: string | null, default_days_per_year: number, is_active: boolean }

export function LeaveTypeManagement({ leaveTypes }: { leaveTypes: LeaveType[] }) {
    const [openAdd, setOpenAdd] = useState(false)
    const [loading, setLoading] = useState(false)

    const [editMode, setEditMode] = useState<LeaveType | null>(null)
    const [deleteMode, setDeleteMode] = useState<LeaveType | null>(null)

    async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const result = await createLeaveType(formData)

        if (result.success) {
            toast.success(result.message)
            setOpenAdd(false)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!editMode) return
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const result = await updateLeaveType(editMode.id, formData)

        if (result.success) {
            toast.success(result.message)
            setEditMode(null)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    async function handleDelete() {
        if (!deleteMode) return
        setLoading(true)
        const result = await deleteLeaveType(deleteMode.id)
        if (result.success) {
            toast.success(result.message)
            setDeleteMode(null)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    return (
        <section className="glass-card-solid rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 bg-white px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                        <Umbrella className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Leave Types</h2>
                        <p className="text-sm text-slate-500">Configure different kinds of time off.</p>
                    </div>
                </div>

                <Dialog open={openAdd} onOpenChange={setOpenAdd}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary hover:bg-primary-hover text-primary-foreground">
                            <Plus className="mr-2 h-4 w-4" /> Add Leave Type
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Leave Type</DialogTitle>
                            <DialogDescription>Create a new category for absence requests.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleAdd} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name *</Label>
                                <Input id="name" name="name" required placeholder="e.g. Annual Leave" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="color">Color Code</Label>
                                    <div className="flex gap-2">
                                        <Input id="color" name="color" type="color" defaultValue="#4f46e5" className="w-12 p-1 h-10" />
                                        <Input type="text" placeholder="#4f46e5" className="flex-1" onChange={(e) => {
                                            const colorInput = document.getElementById('color') as HTMLInputElement
                                            if (colorInput && e.target.value.match(/^#[0-9a-fA-F]{6}$/)) {
                                                colorInput.value = e.target.value
                                            }
                                        }} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="default_days_per_year">Default Annual Limit</Label>
                                    <Input id="default_days_per_year" name="default_days_per_year" type="number" min="0" required defaultValue={14} />
                                </div>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-medium text-slate-900">Active Status</Label>
                                </div>
                                <Switch name="is_active" defaultChecked={true} />
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
                                <Button type="submit" className="bg-primary hover:bg-primary-hover text-primary-foreground" disabled={loading}>
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Save
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="p-6 bg-slate-50">
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead>Leave Type</TableHead>
                                <TableHead>Default Quota</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {leaveTypes.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center p-8 text-slate-500">No leave types found.</TableCell>
                                </TableRow>
                            ) : leaveTypes.map(lt => (
                                <TableRow key={lt.id}>
                                    <TableCell className="font-medium text-slate-900">
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-sm shadow-sm" style={{ backgroundColor: lt.color || '#ccc' }} />
                                            {lt.name}
                                        </div>
                                    </TableCell>
                                    <TableCell>{lt.default_days_per_year} days/yr</TableCell>
                                    <TableCell>
                                        {lt.is_active ?
                                            <Badge variant="outline" className="badge-success">Active</Badge> :
                                            <Badge variant="outline" className="bg-slate-100 text-slate-500 border-slate-200">Inactive</Badge>}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => setEditMode(lt)} className="h-8 w-8 text-slate-500 hover:text-primary"><Pencil className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => setDeleteMode(lt)} className="h-8 w-8 text-slate-500 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={!!editMode} onOpenChange={(open) => !open && setEditMode(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Leave Type</DialogTitle>
                    </DialogHeader>
                    {editMode && (
                        <form onSubmit={handleEdit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-name">Name *</Label>
                                <Input id="edit-name" name="name" required defaultValue={editMode.name} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="edit-color">Color Code</Label>
                                    <div className="flex gap-2">
                                        <Input id="edit-color" name="color" type="color" defaultValue={editMode.color || '#4f46e5'} className="w-12 p-1 h-10" />
                                        <Input type="text" defaultValue={editMode.color || '#4f46e5'} className="flex-1" onChange={(e) => {
                                            const colorInput = document.getElementById('edit-color') as HTMLInputElement
                                            if (colorInput && e.target.value.match(/^#[0-9a-fA-F]{6}$/)) {
                                                colorInput.value = e.target.value
                                            }
                                        }} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="edit-days">Default Annual Limit</Label>
                                    <Input id="edit-days" name="default_days_per_year" type="number" min="0" required defaultValue={editMode.default_days_per_year} />
                                </div>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-medium text-slate-900">Active Status</Label>
                                </div>
                                <Switch name="is_active" defaultChecked={editMode.is_active} />
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setEditMode(null)}>Cancel</Button>
                                <Button type="submit" className="bg-primary hover:bg-primary-hover text-primary-foreground" disabled={loading}>
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Save Changes
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={!!deleteMode} onOpenChange={(open) => !open && setDeleteMode(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Leave Type</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete <strong>{deleteMode?.name}</strong>?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4">
                        <Button type="button" variant="outline" onClick={() => setDeleteMode(null)} disabled={loading}>Cancel</Button>
                        <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    )
}
