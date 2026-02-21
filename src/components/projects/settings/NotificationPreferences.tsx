'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Bell } from "lucide-react"

export function NotificationPreferences() {
    return (
        <Card className="overflow-hidden border-slate-200">
            <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-amber-50/30 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <div className="bg-amber-100 p-2 rounded-lg">
                        <Bell className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                        <CardTitle className="text-lg text-slate-800">Notifications</CardTitle>
                        <CardDescription>Configure alerts for this project.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-6">
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <p className="text-sm font-medium text-slate-900">Low Stock Alerts</p>
                            <p className="text-xs text-slate-500">Receive an email when inventory items fall below the reorder level.</p>
                        </div>
                        <Switch id="low-stock" defaultChecked />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <p className="text-sm font-medium text-slate-900">Daily Log Missing</p>
                            <p className="text-xs text-slate-500">Alert if no daily log is submitted by end of day.</p>
                        </div>
                        <Switch id="missing-log" defaultChecked />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <p className="text-sm font-medium text-slate-900">Milestone Reminders</p>
                            <p className="text-xs text-slate-500">Upcoming deadlines and target completion dates.</p>
                        </div>
                        <Switch id="milestones" defaultChecked={false} />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
