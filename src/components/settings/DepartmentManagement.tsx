'use client'

import { useState } from "react"
import { createDepartment, updateDepartment, deleteDepartment } from "@/lib/actions/organization"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Loader2, Plus, Building2, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"

type Department = { id: string, name: string, code: string | null, description: string | null, is_active: boolean }

export function DepartmentManagement({ departments }: { departments: Department[] }) {
    const [openAdd, setOpenAdd] = useState(false)
    const [loading, setLoading] = useState(false)

    const [editDept, setEditDept] = useState<Department | null>(null)
    const [deleteDept, setDeleteDept] = useState<Department | null>(null)

    async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const result = await createDepartment(formData)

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
        if (!editDept) return
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const result = await updateDepartment(editDept.id, formData)

        if (result.success) {
            toast.success(result.message)
            setEditDept(null)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    async function handleDelete() {
        if (!deleteDept) return
        setLoading(true)
        const result = await deleteDepartment(deleteDept.id)
        if (result.success) {
            toast.success(result.message)
            setDeleteDept(null)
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
                        <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Departments</h2>
                        <p className="text-sm text-slate-500">Manage company departments.</p>
                    </div>
                </div>

                <Dialog open={openAdd} onOpenChange={setOpenAdd}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary hover:bg-primary-hover text-primary-foreground">
                            <Plus className="mr-2 h-4 w-4" /> Add Department
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Department</DialogTitle>
                            <DialogDescription>Create a new department for the organization.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleAdd} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name *</Label>
                                <Input id="name" name="name" required placeholder="e.g. Engineering" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="code">Code (Unique)</Label>
                                <Input id="code" name="code" placeholder="e.g. ENG" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea id="description" name="description" placeholder="Optional details..." />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-medium text-slate-900">Active Status</Label>
                                    <p className="text-sm text-slate-500">Inactive departments cannot be assigned.</p>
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
                                <TableHead>Name</TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {departments.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center p-8 text-slate-500">No departments found.</TableCell>
                                </TableRow>
                            ) : departments.map(dept => (
                                <TableRow key={dept.id}>
                                    <TableCell className="font-medium text-slate-900">
                                        {dept.name}
                                        {dept.description && <div className="text-xs text-slate-500 mt-1">{dept.description}</div>}
                                    </TableCell>
                                    <TableCell><span className="font-mono text-sm text-slate-600 bg-slate-100 px-2 py-1 rounded">{dept.code || '-'}</span></TableCell>
                                    <TableCell>
                                        {dept.is_active ?
                                            <Badge variant="outline" className="badge-success">Active</Badge> :
                                            <Badge variant="outline" className="bg-slate-100 text-slate-500 border-slate-200">Inactive</Badge>}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => setEditDept(dept)} className="h-8 w-8 text-slate-500 hover:text-primary"><Pencil className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => setDeleteDept(dept)} className="h-8 w-8 text-slate-500 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={!!editDept} onOpenChange={(open) => !open && setEditDept(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Department</DialogTitle>
                    </DialogHeader>
                    {editDept && (
                        <form onSubmit={handleEdit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-name">Name *</Label>
                                <Input id="edit-name" name="name" required defaultValue={editDept.name} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-code">Code</Label>
                                <Input id="edit-code" name="code" defaultValue={editDept.code || ''} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-description">Description</Label>
                                <Textarea id="edit-description" name="description" defaultValue={editDept.description || ''} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-medium text-slate-900">Active Status</Label>
                                </div>
                                <Switch name="is_active" defaultChecked={editDept.is_active} />
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setEditDept(null)}>Cancel</Button>
                                <Button type="submit" className="bg-primary hover:bg-primary-hover text-primary-foreground" disabled={loading}>
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Save Changes
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={!!deleteDept} onOpenChange={(open) => !open && setDeleteDept(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Department</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete <strong>{deleteDept?.name}</strong>? This action cannot be undone.
                            If users are currently assigned to this department, the deletion will be blocked.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4">
                        <Button type="button" variant="outline" onClick={() => setDeleteDept(null)} disabled={loading}>Cancel</Button>
                        <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    )
}
