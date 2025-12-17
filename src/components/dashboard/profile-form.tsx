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
    userRole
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
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>
                    Update your personal details here.
                </CardDescription>
            </CardHeader>
            <form action={formAction}>
                <CardContent className="space-y-4">

                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            value={userEmail}
                            disabled
                            className="bg-slate-100 text-slate-500"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="full_name">Full Name</Label>
                        <Input
                            id="full_name"
                            name="full_name"
                            defaultValue={initialFullName}
                            placeholder="Enter your full name"
                            required
                        />
                        {state.error && <p className="text-sm text-red-500">{state.error}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="role">Role</Label>
                        <div className="p-2 border rounded-md bg-slate-50 text-slate-600 text-sm font-medium capitalize">
                            {userRole || 'User'}
                        </div>
                    </div>

                </CardContent>
                <CardFooter className="flex justify-end">
                    <Button type="submit" disabled={isPending}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                    </Button>
                </CardFooter>
            </form>
        </Card>
    )
}
