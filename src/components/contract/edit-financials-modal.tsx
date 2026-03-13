"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Settings2, Loader2, Save } from "lucide-react"
import { toast } from "sonner"
import { UpdateProjectFinancialSettingsSchema, UpdateProjectFinancialSettingsInput } from "@/lib/schemas/ipc-billing"
import { updateProjectFinancialSettingsAction } from "@/lib/actions/ipc-billing"

export function EditFinancialSettingsModal({
    projectId,
    currentVatRate,
    currentRetentionRate,
    currentRetentionCeiling
}: {
    projectId: string
    currentVatRate: number
    currentRetentionRate: number
    currentRetentionCeiling: number
}) {
    const [isOpen, setIsOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const form = useForm<UpdateProjectFinancialSettingsInput>({
        resolver: zodResolver(UpdateProjectFinancialSettingsSchema),
        defaultValues: {
            vat_rate: currentVatRate,
            retention_rate_per_ipc: currentRetentionRate,
            retention_ceiling_pct: currentRetentionCeiling
        }
    })

    const onSubmit = async (values: UpdateProjectFinancialSettingsInput) => {
        setIsSubmitting(true)

        const result = await updateProjectFinancialSettingsAction(projectId, values)

        if (result.success) {
            toast.success("Project financial settings updated.")
            setIsOpen(false)
        } else {
            toast.error(result.error)
        }

        setIsSubmitting(false)
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800">
                    <Settings2 className="w-4 h-4 mr-2" />
                    Edit Settings
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Financial Parameters</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="vat_rate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>VAT Rate (%)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            max="100"
                                            {...field}
                                            onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                                        />
                                    </FormControl>
                                    <FormDescription>Current default is 18%. 1/3 will be withheld automatically.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="retention_rate_per_ipc"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Retention per IPC (%)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            max="100"
                                            {...field}
                                            onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                                        />
                                    </FormControl>
                                    <FormDescription>Percentage deducted from gross certified per IPC.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="retention_ceiling_pct"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Retention Ceiling limit (%)</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            max="100"
                                            {...field}
                                            onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                                        />
                                    </FormControl>
                                    <FormDescription>Total retention cannot exceed this percentage of the total contract sum.</FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end pt-4">
                            <Button type="button" variant="outline" className="mr-2" onClick={() => setIsOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700">
                                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Changes
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
