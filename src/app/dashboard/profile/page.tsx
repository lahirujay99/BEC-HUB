import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"
import { ProfileForm } from "@/components/dashboard/profile-form"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Mail, Phone, Shield } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default async function ProfilePage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        redirect('/login')
    }

    // Fetch profile
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    const fullName = profile?.full_name || 'User'
    const initials = fullName.slice(0, 2).toUpperCase()
    const role = profile?.role || 'User'

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">User Profile</h1>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">

                {/* LEFT COLUMN: IDENTITY CARD */}
                <div className="md:col-span-4 lg:col-span-3">
                    <Card className="overflow-hidden border-none shadow-md">
                        {/* Decorative Background */}
                        <div className="h-24 bg-gradient-to-r from-indigo-500 to-purple-500"></div>

                        <CardContent className="relative pt-0 flex flex-col items-center">
                            {/* Avatar - positioned to overlap the background */}
                            <div className="-mt-12 mb-4 p-1 bg-white rounded-full">
                                <Avatar className="h-24 w-24 border-2 border-white shadow-sm">
                                    <AvatarImage src={profile?.avatar_url} />
                                    <AvatarFallback className="bg-slate-100 text-slate-600 text-2xl font-bold">
                                        {initials}
                                    </AvatarFallback>
                                </Avatar>
                            </div>

                            <div className="text-center space-y-1 mb-6">
                                <h2 className="text-xl font-bold text-slate-900">{fullName}</h2>
                                <Badge variant="secondary" className="px-3 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 capitalize">
                                    {role}
                                </Badge>
                            </div>

                            <div className="w-full space-y-3 pt-4 border-t border-slate-100">
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Mail className="h-4 w-4 text-slate-400" />
                                    <span className="truncate">{user.email}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Phone className="h-4 w-4 text-slate-400" />
                                    <span>+94 7X XXX XXXX</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Shield className="h-4 w-4 text-slate-400" />
                                    <span className="capitalize">{role} Account</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* RIGHT COLUMN: EDIT FORM */}
                <div className="md:col-span-8 lg:col-span-9">
                    <ProfileForm
                        userEmail={user.email || ''}
                        initialFullName={profile?.full_name || ''}
                        userRole={profile?.role || ''}
                    />
                </div>

            </div>
        </div>
    )
}
