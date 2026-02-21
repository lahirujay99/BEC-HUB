import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, UserPlus, Shield, MoreHorizontal } from "lucide-react"

export function TeamManagement() {
    return (
        <Card className="overflow-hidden border-slate-200">
            <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-emerald-50/30 border-b border-slate-100">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-emerald-100 p-2 rounded-lg">
                            <Users className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                            <CardTitle className="text-lg text-slate-800">Team</CardTitle>
                            <CardDescription>Manage who has access to this project.</CardDescription>
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-6">
                <div className="space-y-4">
                    {/* Placeholder Team Members */}
                    <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-medium">
                                AD
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-900">Admin User</p>
                                <p className="text-xs text-slate-500">admin@bec.com</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 flex items-center gap-1">
                                <Shield className="h-3 w-3" /> Owner
                            </Badge>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-medium">
                                PM
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-900">Project Manager</p>
                                <p className="text-xs text-slate-500">pm@bec.com</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Badge variant="outline" className="text-slate-600">Editor</Badge>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                    <Button variant="outline" className="w-full mt-2 border-dashed border-slate-300 text-slate-600 hover:text-slate-900">
                        <UserPlus className="mr-2 h-4 w-4" />
                        Invite Team Member
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
