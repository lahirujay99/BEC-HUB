'use client'

import { useState } from "react"
import { useRouter } from "next/navigation"
import { deleteProjectAction } from "@/app/dashboard/actions"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Bomb, AlertOctagon, Archive, Trash2, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface DangerZoneProps {
    project: {
        id: string
        name: string
        contract_no: string
    }
}

export function DangerZone({ project }: DangerZoneProps) {
    const router = useRouter()
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteConfirmation, setDeleteConfirmation] = useState("")

    // We expect the user to type exactly the contract number to delete
    const expectedConfirmation = project.contract_no

    const handleDelete = async () => {
        setIsDeleting(true)
        try {
            const formData = new FormData()
            formData.append('id', project.id)

            const result = await deleteProjectAction(formData)

            if (result.success) {
                toast.success('Project deleted permanently', {
                    description: 'Redirecting to overview...'
                })
                router.push('/dashboard')
                router.refresh()
            } else {
                toast.error(result.message || 'Failed to delete project')
                setIsDeleting(false)
            }
        } catch (error: unknown) {
            console.error(error)
            toast.error('An unexpected error occurred')
            setIsDeleting(false)
        }
    }

    return (
        <Card className="overflow-hidden border-red-200">
            <CardHeader className="pb-4 bg-gradient-to-r from-red-50 to-red-100/50 border-b border-red-100">
                <div className="flex items-center gap-2">
                    <div className="bg-red-100 p-2 rounded-lg">
                        <Bomb className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                        <CardTitle className="text-lg text-red-800">Danger Zone</CardTitle>
                        <CardDescription className="text-red-600/80">Irreversible and highly destructive actions.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-6">
                <div className="space-y-6">

                    {/* Archive Project */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-100">
                        <div>
                            <h4 className="font-semibold text-slate-900">Archive Project</h4>
                            <p className="text-sm text-slate-500 mt-1">
                                Mark this project as archived. It will be hidden from active lists but kept in history.
                            </p>
                        </div>
                        <Button variant="outline" className="shrink-0 text-slate-700">
                            <Archive className="mr-2 h-4 w-4" />
                            Archive Project
                        </Button>
                    </div>

                    {/* Delete Project */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-red-100 bg-red-50/50">
                        <div>
                            <h4 className="font-semibold text-red-900">Delete Project</h4>
                            <p className="text-sm text-red-700/80 mt-1 max-w-[500px]">
                                Once you delete a project, there is no going back. Please be certain. All related data including logs, inventory, and documents will be permanently wiped.
                            </p>
                        </div>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" className="shrink-0">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Project
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <div className="mx-auto rounded-full bg-red-100 p-3 w-fit mb-2">
                                        <AlertOctagon className="h-6 w-6 text-red-600" />
                                    </div>
                                    <AlertDialogTitle className="text-center text-red-600">Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription className="text-center text-slate-600">
                                        This action **cannot** be undone. This will permanently delete the
                                        <span className="font-semibold text-slate-900"> {project.name} </span>
                                        project and remove all associated data from our servers.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>

                                <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="confirm" className="text-slate-700">
                                            Please type <span className="font-mono font-bold select-all bg-slate-100 px-1 rounded">{expectedConfirmation}</span> to confirm.
                                        </Label>
                                        <Input
                                            id="confirm"
                                            value={deleteConfirmation}
                                            onChange={(e) => setDeleteConfirmation(e.target.value)}
                                            placeholder={expectedConfirmation}
                                            className="font-mono"
                                        />
                                    </div>
                                </div>

                                <AlertDialogFooter className="sm:justify-between w-full">
                                    <AlertDialogCancel onClick={() => setDeleteConfirmation("")}>Cancel</AlertDialogCancel>
                                    <Button
                                        variant="destructive"
                                        onClick={handleDelete}
                                        disabled={deleteConfirmation !== expectedConfirmation || isDeleting}
                                    >
                                        {isDeleting ? (
                                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...</>
                                        ) : (
                                            "I understand the consequences, delete this project"
                                        )}
                                    </Button>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>

                </div>
            </CardContent>
        </Card>
    )
}
