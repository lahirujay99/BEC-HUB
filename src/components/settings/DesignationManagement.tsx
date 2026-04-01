'use client'

import { useState } from "react"
import { createDesignation, updateDesignation, deleteDesignation } from "@/lib/actions/organization"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Loader2, Plus, Contact, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Designation = { id: string, title: string, level: string | null, description: string | null, is_active: boolean }

export function DesignationManagement({ designations }: { designations: Designation[] }) {
    const [openAdd, setOpenAdd] = useState(false)
    const [loading, setLoading] = useState(false)

    const [editDesig, setEditDesig] = useState<Designation | null>(null)
    const [deleteDesig, setDeleteDesig] = useState<Designation | null>(null)

    async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const result = await createDesignation(formData)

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
        if (!editDesig) return
        setLoading(true)
        const formData = new FormData(e.currentTarget)
        const result = await updateDesignation(editDesig.id, formData)

        if (result.success) {
            toast.success(result.message)
            setEditDesig(null)
        } else {
            toast.error(result.message)
        }
        setLoading(false)
    }

    async function handleDelete() {
        if (!deleteDesig) return
        setLoading(true)
        const result = await deleteDesignation(deleteDesig.id)
        if (result.success) {
            toast.success(result.message)
            setDeleteDesig(null)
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
                        <Contact className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Designations</h2>
                        <p className="text-sm text-slate-500">Manage job titles and seniority levels.</p>
                    </div>
                </div>

                <Dialog open={openAdd} onOpenChange={setOpenAdd}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary hover:bg-primary-hover text-primary-foreground">
                            <Plus className="mr-2 h-4 w-4" /> Add Designation
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Designation</DialogTitle>
                            <DialogDescription>Create a new job title.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleAdd} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Job Title *</Label>
                                <Input id="title" name="title" required placeholder="e.g. Site Engineer" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="level">Seniority Level</Label>
                                <Select name="level" defaultValue="Mid">
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select level" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Junior">Junior</SelectItem>
                                        <SelectItem value="Mid">Mid-Level</SelectItem>
                                        <SelectItem value="Senior">Senior</SelectItem>
                                        <SelectItem value="Lead">Lead</SelectItem>
                                        <SelectItem value="Director">Director</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description (Optional)</Label>
                                <Textarea id="description" name="description" placeholder="Optional details..." />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-medium text-slate-900">Active Status</Label>
                                    <p className="text-sm text-slate-500">Inactive designations cannot be assigned.</p>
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
                                <TableHead>Title</TableHead>
                                <TableHead>Level</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {designations.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center p-8 text-slate-500">No designations found.</TableCell>
                                </TableRow>
                            ) : designations.map(desig => (
                                <TableRow key={desig.id}>
                                    <TableCell className="font-medium text-slate-900">
                                        {desig.title}
                                    </TableCell>
                                    <TableCell>
                                        {desig.level ? (
                                            <Badge variant="secondary" className="bg-slate-100 text-slate-700">{desig.level}</Badge>
                                        ) : '-'}
                                    </TableCell>
                                    <TableCell>
                                        {desig.is_active ?
                                            <Badge variant="outline" className="badge-success">Active</Badge> :
                                            <Badge variant="outline" className="bg-slate-100 text-slate-500 border-slate-200">Inactive</Badge>}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => setEditDesig(desig)} className="h-8 w-8 text-slate-500 hover:text-primary"><Pencil className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={() => setDeleteDesig(desig)} className="h-8 w-8 text-slate-500 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={!!editDesig} onOpenChange={(open) => !open && setEditDesig(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Designation</DialogTitle>
                    </DialogHeader>
                    {editDesig && (
                        <form onSubmit={handleEdit} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-title">Job Title *</Label>
                                <Input id="edit-title" name="title" required defaultValue={editDesig.title} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-level">Seniority Level</Label>
                                <Select name="level" defaultValue={editDesig.level || "Mid"}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select level" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Junior">Junior</SelectItem>
                                        <SelectItem value="Mid">Mid-Level</SelectItem>
                                        <SelectItem value="Senior">Senior</SelectItem>
                                        <SelectItem value="Lead">Lead</SelectItem>
                                        <SelectItem value="Director">Director</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-description">Description</Label>
                                <Textarea id="edit-description" name="description" defaultValue={editDesig.description || ''} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="space-y-0.5">
                                    <Label className="text-sm font-medium text-slate-900">Active Status</Label>
                                </div>
                                <Switch name="is_active" defaultChecked={editDesig.is_active} />
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setEditDesig(null)}>Cancel</Button>
                                <Button type="submit" className="bg-primary hover:bg-primary-hover text-primary-foreground" disabled={loading}>
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Save Changes
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={!!deleteDesig} onOpenChange={(open) => !open && setDeleteDesig(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Designation</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete <strong>{deleteDesig?.title}</strong>? This action cannot be undone.
                            If users are currently assigned to this designation, the deletion will be blocked.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4">
                        <Button type="button" variant="outline" onClick={() => setDeleteDesig(null)} disabled={loading}>Cancel</Button>
                        <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    )
}
