'use client'

import { useState } from "react"
import { updateProjectAction } from "@/app/dashboard/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Settings2, Loader2, Save } from "lucide-react"
import { toast } from "sonner"

interface ProjectSettingsFormProps {
    project: {
        id: string
        name: string
        contract_no: string
        location: string
        parent_scheme_name: string | null
        client_division: string | null
        contract_value: number | string
        contingency_rate: number | string
    }
}

export function ProjectSettingsForm({ project }: ProjectSettingsFormProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [formData, setFormData] = useState({
        name: project.name || '',
        location: project.location || '',
        parent_scheme_name: project.parent_scheme_name || '',
        client_division: project.client_division || '',
        contract_value: project.contract_value || '',
        contingency_rate: project.contingency_rate || '',
    })

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        try {
            const formDataObj = new FormData()
            formDataObj.append('id', project.id)
            Object.entries(formData).forEach(([key, value]) => {
                formDataObj.append(key, value.toString())
            })

            const result = await updateProjectAction(formDataObj)
            if (result.success) {
                toast.success('Project details updated successfully')
            } else {
                toast.error(result.message || 'Failed to update project')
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
            <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-indigo-50/30 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <div className="bg-indigo-100 p-2 rounded-lg">
                        <Settings2 className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                        <CardTitle className="text-lg text-slate-800">General Details</CardTitle>
                        <CardDescription>Update the core information about this project.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="text-slate-700 font-medium">Project Name</Label>
                            <Textarea
                                id="name"
                                value={formData.name}
                                onChange={(e) => handleInputChange('name', e.target.value)}
                                className="min-h-[80px]"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="contract_no" className="text-slate-500">Contract No (Read-only)</Label>
                                <Input
                                    id="contract_no"
                                    value={project.contract_no || ''}
                                    readOnly
                                    className="bg-slate-50 text-slate-500 cursor-not-allowed"
                                />
                                <p className="text-[10px] text-slate-400">Contract numbers cannot be changed after creation.</p>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="location" className="text-slate-700 font-medium">Location / Zone</Label>
                                <Input
                                    id="location"
                                    value={formData.location}
                                    onChange={(e) => handleInputChange('location', e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="parent_scheme_name" className="text-slate-700 font-medium">Parent Scheme Name</Label>
                                <Input
                                    id="parent_scheme_name"
                                    value={formData.parent_scheme_name}
                                    onChange={(e) => handleInputChange('parent_scheme_name', e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="client_division" className="text-slate-700 font-medium">Client Division</Label>
                                <Input
                                    id="client_division"
                                    value={formData.client_division}
                                    onChange={(e) => handleInputChange('client_division', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="contract_value" className="text-slate-700 font-medium">Base Contract Value (LKR)</Label>
                                <Input
                                    id="contract_value"
                                    type="number"
                                    step="0.01"
                                    value={formData.contract_value}
                                    onChange={(e) => handleInputChange('contract_value', e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="contingency_rate" className="text-slate-700 font-medium">Contingency Rate (%)</Label>
                                <Input
                                    id="contingency_rate"
                                    type="number"
                                    value={formData.contingency_rate}
                                    onChange={(e) => handleInputChange('contingency_rate', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-slate-100">
                        <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 shadow-sm" disabled={isLoading}>
                            {isLoading ? (
                                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving Changes...</>
                            ) : (
                                <><Save className="mr-2 h-4 w-4" /> Save General Details</>
                            )}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}
