'use client'

import { useActionState } from "react"
import { updateProfile, type ProfileState } from "@/app/dashboard/profile/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { useEffect } from "react"
import { Loader2 } from "lucide-react"

const initialState: ProfileState = {
    message: '',
    error: '',
    success: false
}

export function ProfileForm({
    userEmail,
    initialFullName,
    userRole: _userRole
}: {
    userEmail: string
    initialFullName: string
    userRole: string
}) {
    const [state, formAction, isPending] = useActionState(updateProfile, initialState)

    useEffect(() => {
        if (state.success) {
            toast.success(state.message)
        } else if (state.error) {
            toast.error(state.error)
        }
    }, [state])

    return (
        <Card className="w-full h-full border-none shadow-md">
            <CardHeader className="pb-4 border-b border-slate-100 mb-6">
                <CardTitle className="text-xl">Edit Profile</CardTitle>
                <CardDescription>
                    Manage your public profile and private information.
                </CardDescription>
            </CardHeader>
            <form action={formAction}>
                <CardContent className="space-y-6">

                    <div className="grid gap-2">
                        <Label htmlFor="full_name">Full Name</Label>
                        <Input
                            id="full_name"
                            name="full_name"
                            defaultValue={initialFullName ?? ''}
                            placeholder="Enter your full name"
                            required
                            className="bg-white"
                        />
                        {state.error && <p className="text-sm text-red-500">{state.error}</p>}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                            id="email"
                            value={userEmail ?? ''}
                            disabled
                            readOnly
                            className="bg-slate-50 text-slate-500 border-slate-200"
                        />
                        <p className="text-xs text-slate-400">Email addresses cannot be changed.</p>
                    </div>



                </CardContent>
                <CardFooter className="flex justify-end pt-6 border-t border-slate-100 mt-6">
                    <Button type="submit" disabled={isPending} className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[140px]">
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                    </Button>
                </CardFooter>
            </form>
        </Card>
    )
}
