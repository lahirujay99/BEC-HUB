"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
    Dialog,
    DialogContent,
    DialogDescription,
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
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { CalendarPlus, Loader2, Send, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { CreateTimeExtensionSchema, CreateTimeExtensionInput } from "@/lib/schemas/time-extensions"
import { createTimeExtensionAction } from "@/lib/actions/time-extensions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { differenceInDays } from "date-fns"

export function EotRequestModal({ projectId }: { projectId: string }) {
    const [isOpen, setIsOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const form = useForm<any>({
        resolver: zodResolver(CreateTimeExtensionSchema),
        defaultValues: {
            reason_category: "other",
            description: "",
            requested_days: 1,
            is_excusable: true,
            is_compensable: false,
            clause_reference: "",
            reference_no: "",
            delay_event_date: "",
            notice_date: "",
            effective_from: "",
            evidence_url: ""
        }
    })

    const watchDelayEventDate = form.watch("delay_event_date")
    const watchNoticeDate = form.watch("notice_date")

    const noticeGap = (watchDelayEventDate && watchNoticeDate) 
        ? differenceInDays(new Date(watchNoticeDate as string), new Date(watchDelayEventDate as string))
        : 0

    const isLateNotice = noticeGap > 28

    const onSubmit = async (data: any) => {
        setIsSubmitting(true)
        const values = data as CreateTimeExtensionInput

        const result = await createTimeExtensionAction(projectId, values)

        if (result.success) {
            toast.success("EOT request created in draft.")
            setIsOpen(false)
            form.reset()
        } else {
            toast.error(result.error || "Failed to create EOT request")
        }

        setIsSubmitting(false)
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 text-warning hover:bg-warning/10 border border-warning/20">
                    <CalendarPlus className="w-4 h-4 mr-2" />
                    Request Extension
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-warning">
                        <CalendarPlus className="w-5 h-5" />
                        New Extension of Time Request
                    </DialogTitle>
                    <DialogDescription>
                        Submit a formal request for time extension due to excusable delay events.
                    </DialogDescription>
                </DialogHeader>

                {isLateNotice && (
                    <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 py-3">
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <AlertTitle className="text-sm font-bold text-destructive">Contractual Notice Warning</AlertTitle>
                        <AlertDescription className="text-xs text-destructive">
                            FIDIC/SBD-2 typically requires notice within 28 days of the delay event. Your notice is {noticeGap} days after the event.
                        </AlertDescription>
                    </Alert>
                )}

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="reason_category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Reason Category</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a reason" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="weather">Adverse Weather</SelectItem>
                                                <SelectItem value="force_majeure">Force Majeure</SelectItem>
                                                <SelectItem value="employer_delay">Employer/Client Delay</SelectItem>
                                                <SelectItem value="variation_impact">Variation Order Impact</SelectItem>
                                                <SelectItem value="authority_delay">Authority/Permit Delay</SelectItem>
                                                <SelectItem value="material_shortage">Unforeseen Shortage</SelectItem>
                                                <SelectItem value="other">Other Excusable Cause</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="requested_days"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Requested Extension (Days)</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min="1"
                                                {...field}
                                                onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Detailed Justification</FormLabel>
                                    <FormControl>
                                        <Textarea 
                                            placeholder="Explain the cause and impact on the critical path..." 
                                            className="min-h-[100px]"
                                            {...field} 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="clause_reference"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Contract Clause</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. Clause 8.4" {...field} />
                                        </FormControl>
                                        <FormDescription className="text-[10px]">Reference to ICTAD/SBD-2 or FIDIC</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="reference_no"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Reference Number</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. WB/EOT/2026/01" {...field} />
                                        </FormControl>
                                        <FormDescription className="text-[10px]">Official letter reference</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="delay_event_date"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Event Date</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="notice_date"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Notice Date</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="effective_from"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Effective From</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => setIsOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button 
                                type="submit" 
                                disabled={isSubmitting} 
                                className="bg-warning hover:bg-warning/90 text-primary-foreground min-w-[140px]"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Send className="w-4 h-4 mr-2" />
                                )}
                                Save as Draft
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
