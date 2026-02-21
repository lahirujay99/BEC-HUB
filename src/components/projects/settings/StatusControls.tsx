'use client'

import { useState } from "react"
import { useRouter } from "next/navigation"
import { updateProjectStatusAction } from "@/app/dashboard/actions"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

import { Building2, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface StatusControlsProps {
    project: {
        id: string
        status: string
    }
}

export function StatusControls({ project }: StatusControlsProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [activeStatus, setActiveStatus] = useState(project.status || 'active')

    const currentStatus = activeStatus

    const handleStatusChange = async (newStatus: string) => {
        if (newStatus === currentStatus) return

        setIsLoading(true)
        try {
            const formData = new FormData()
            formData.append('id', project.id)
            formData.append('status', newStatus)

            const result = await updateProjectStatusAction(formData)

            if (result.success) {
                setActiveStatus(newStatus)
                toast.success(`Project marked as ${newStatus.replace('_', ' ')}`)
                router.refresh()
            } else {
                toast.error(result.message || 'Failed to update status')
            }
        } catch (error: unknown) {
            console.error(error)
            toast.error('An unexpected error occurred')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Card className="overflow-hidden border-slate-200">
            <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-blue-50/30 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <div className="bg-blue-100 p-2 rounded-lg">
                        <Building2 className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <CardTitle className="text-lg text-slate-800">Project Status</CardTitle>
                        <CardDescription>Change the operational state of this project.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    {/* Active State */}
                    <div
                        className={`relative rounded-xl border-2 p-4 transition-all ${currentStatus === 'active'
                            ? 'border-indigo-500 bg-indigo-50/50 shadow-sm'
                            : 'border-slate-100 bg-white hover:border-indigo-200 cursor-pointer'
                            }`}
                        onClick={() => currentStatus !== 'active' && handleStatusChange('active')}
                    >
                        {currentStatus === 'active' && (
                            <div className="absolute top-3 right-3 text-indigo-600">
                                <CheckCircle2 className="h-5 w-5" />
                            </div>
                        )}
                        <h4 className={`font-semibold ${currentStatus === 'active' ? 'text-indigo-900' : 'text-slate-700'}`}>Active</h4>
                        <p className="text-xs text-slate-500 mt-1 pr-6">Project is currently ongoing and active for all operations.</p>

                        {isLoading && currentStatus !== 'active' && (
                            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm flex items-center justify-center rounded-xl">
                                <Loader2 className="h-5 w-5 text-indigo-500 animate-spin" />
                            </div>
                        )}
                    </div>

                    {/* On Hold State */}
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <div
                                className={`relative rounded-xl border-2 p-4 transition-all ${currentStatus === 'suspended'
                                    ? 'border-amber-500 bg-amber-50/50 shadow-sm'
                                    : 'border-slate-100 bg-white hover:border-amber-200 cursor-pointer'
                                    }`}
                            >
                                {currentStatus === 'suspended' && (
                                    <div className="absolute top-3 right-3 text-amber-600">
                                        <CheckCircle2 className="h-5 w-5" />
                                    </div>
                                )}
                                <h4 className={`font-semibold ${currentStatus === 'suspended' ? 'text-amber-900' : 'text-slate-700'}`}>On Hold</h4>
                                <p className="text-xs text-slate-500 mt-1 pr-6">Temporarily suspend project activities and notifications.</p>
                            </div>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle className="flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                                    Mark Project as On Hold?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will temporarily suspend some active features. You can resume the project at any time by marking it Active again.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => handleStatusChange('suspended')}
                                    className="bg-amber-500 hover:bg-amber-600"
                                >
                                    Confirm On Hold
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    {/* Completed State */}
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <div
                                className={`relative rounded-xl border-2 p-4 transition-all ${currentStatus === 'completed'
                                    ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                                    : 'border-slate-100 bg-white hover:border-emerald-200 cursor-pointer'
                                    }`}
                            >
                                {currentStatus === 'completed' && (
                                    <div className="absolute top-3 right-3 text-emerald-600">
                                        <CheckCircle2 className="h-5 w-5" />
                                    </div>
                                )}
                                <h4 className={`font-semibold ${currentStatus === 'completed' ? 'text-emerald-900' : 'text-slate-700'}`}>Completed</h4>
                                <p className="text-xs text-slate-500 mt-1 pr-6">Mark the project as fully delivered. Sets it to read-only.</p>
                            </div>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="sm:max-w-[425px]">
                            <AlertDialogHeader>
                                <div className="mx-auto rounded-full bg-emerald-100 p-3 w-fit mb-2">
                                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                                </div>
                                <AlertDialogTitle className="text-center">Complete Project?</AlertDialogTitle>
                                <AlertDialogDescription className="text-center">
                                    Are you sure you want to mark this project as completed? This will lock most editing features and disable notifications.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter className="sm:justify-center gap-2 mt-4">
                                <AlertDialogCancel className="mt-0">Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => handleStatusChange('completed')}
                                    className="bg-emerald-600 hover:bg-emerald-700"
                                >
                                    Mark as Completed
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                </div>
            </CardContent>
        </Card>
    )
}
