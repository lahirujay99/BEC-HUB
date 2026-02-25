import { format } from "date-fns"
import { Building2, MapPin, Phone, Mail, Calendar, IdCard, Briefcase, ChevronDown, ChevronUp } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { useState } from "react"
import { Button } from "@/components/ui/button"

export interface EmployeeProfile {
    id: string
    full_name: string
    email: string
    phone?: string | null
    nic_number?: string | null
    address?: string | null
    date_of_birth?: string | null
    date_joined?: string | null
    emergency_contact_name?: string | null
    emergency_contact_phone?: string | null
    employment_type?: string | null
    role: string
    is_active: boolean
    department?: {
        name: string
    } | null
    designation?: {
        title: string
    } | null
}

interface EmployeeCardProps {
    profile: EmployeeProfile
    expandable?: boolean
    isExecutive?: boolean
}

export function EmployeeCard({ profile, expandable = false }: EmployeeCardProps) {
    const [expanded, setExpanded] = useState(!expandable)

    const Initials = profile.full_name
        ?.split(' ')
        .map(n => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase() || '?'

    return (
        <Card className="overflow-hidden bg-white shadow-sm border border-slate-200">
            <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-14 w-14 border-2 border-white shadow-sm">
                            <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-lg">
                                {Initials}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                {profile.full_name}
                                {!profile.is_active && (
                                    <Badge variant="secondary" className="bg-rose-100 text-rose-700 hover:bg-rose-100">Inactive</Badge>
                                )}
                            </CardTitle>
                            <div className="text-sm text-slate-500 font-medium mt-1 flex items-center gap-2">
                                <Briefcase className="h-4 w-4" />
                                {profile.designation?.title || profile.role || "No Designation"}
                            </div>
                        </div>
                    </div>

                    {expandable && (
                        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}>
                            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                    )}
                </div>
            </CardHeader>

            {expanded && (
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">

                        {/* Contact Info */}
                        <div className="space-y-4">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Contact</h4>

                            <div className="flex items-start gap-3 text-sm">
                                <Mail className="h-4 w-4 text-slate-400 mt-0.5" />
                                <div>
                                    <p className="text-slate-900 font-medium">{profile.email}</p>
                                    <p className="text-slate-500 text-xs text-muted-foreground">Work Email</p>
                                </div>
                            </div>

                            {profile.phone && (
                                <div className="flex items-start gap-3 text-sm">
                                    <Phone className="h-4 w-4 text-slate-400 mt-0.5" />
                                    <div>
                                        <p className="text-slate-900 font-medium">{profile.phone}</p>
                                        <p className="text-slate-500 text-xs text-muted-foreground">Mobile</p>
                                    </div>
                                </div>
                            )}

                            {profile.address && (
                                <div className="flex items-start gap-3 text-sm">
                                    <MapPin className="h-4 w-4 text-slate-400 mt-0.5" />
                                    <div>
                                        <p className="text-slate-900 font-medium">{profile.address}</p>
                                        <p className="text-slate-500 text-xs text-muted-foreground">Residential Address</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Organizational Info */}
                        <div className="space-y-4">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Organization</h4>

                            <div className="flex items-start gap-3 text-sm">
                                <Building2 className="h-4 w-4 text-slate-400 mt-0.5" />
                                <div>
                                    <p className="text-slate-900 font-medium">{profile.department?.name || 'Unassigned'}</p>
                                    <p className="text-slate-500 text-xs text-muted-foreground">Department</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3 text-sm">
                                <IdCard className="h-4 w-4 text-slate-400 mt-0.5" />
                                <div>
                                    <p className="text-slate-900 font-medium capitalize">{profile.employment_type || 'Permanent'}</p>
                                    <p className="text-slate-500 text-xs text-muted-foreground">Employment Type</p>
                                </div>
                            </div>

                            {profile.date_joined && (
                                <div className="flex items-start gap-3 text-sm">
                                    <Calendar className="h-4 w-4 text-slate-400 mt-0.5" />
                                    <div>
                                        <p className="text-slate-900 font-medium">
                                            {format(new Date(profile.date_joined), 'MMM d, yyyy')}
                                        </p>
                                        <p className="text-slate-500 text-xs text-muted-foreground">Date Joined</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Personal Details */}
                        {profile.nic_number || profile.date_of_birth ? (
                            <div className="space-y-4 md:col-span-2 pt-4 border-t border-slate-100">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Personal & Emergency</h4>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {profile.nic_number && (
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-slate-500 w-24">NIC:</span>
                                            <span className="font-medium text-slate-900">{profile.nic_number}</span>
                                        </div>
                                    )}
                                    {profile.date_of_birth && (
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-slate-500 w-24">DOB:</span>
                                            <span className="font-medium text-slate-900">
                                                {format(new Date(profile.date_of_birth), 'MMM d, yyyy')}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </CardContent>
            )}
        </Card>
    )
}
