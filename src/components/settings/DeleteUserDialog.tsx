'use client'

import { useState } from "react"
import { Trash2, AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"

// Shared Actions
import { deleteSystemUser } from "@/app/dashboard/settings/actions"

type Profile = {
    id: string
    full_name: string
    role: string
}

export function DeleteUserDialog({ user }: { user: Profile }) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    async function handleDelete() {
        try {
            setLoading(true)
            setError(null)

            // Submit via Server Action (bypasses RLS utilizing Service Role)
            const result = await deleteSystemUser(user.id)

            if (!result.success) {
                throw new Error(result.error)
            }

            setOpen(false)
        } catch (error: unknown) {
            const err = error as Error
            setError(err.message || "Failed to delete user.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-destructive hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete User</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                        </div>
                        <DialogTitle>Delete System User</DialogTitle>
                    </div>
                    <DialogDescription className="pt-3">
                        You are about to permanently delete <strong>{user.full_name}</strong> from the BEC Hub system.
                    </DialogDescription>
                </DialogHeader>

                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-sm text-destructive">
                    <p><strong>Warning:</strong> This action is strictly irreversible.</p>
                    <ul className="list-disc pl-5 mt-2 space-y-1">
                        <li>Their authentication account will be destroyed.</li>
                        <li>Their profile and role bindings will be wiped.</li>
                        <li>Any project access permissions will be revoked.</li>
                    </ul>
                </div>

                {error && (
                    <div className="bg-destructive/10 text-destructive p-3 rounded-md text-sm font-medium">
                        {error}
                    </div>
                )}

                <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
                        {loading ? "Deleting..." : "Permanently Delete"}
                    </Button>
                </DialogFooter>

            </DialogContent>
        </Dialog>
    )
}
