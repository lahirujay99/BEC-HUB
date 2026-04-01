'use client'

import { useState } from "react"
import { useFormStatus } from "react-dom"
import { CalendarIcon, CreditCard, Loader2 } from "lucide-react"
import { format, parseISO, addDays, isBefore, isAfter, startOfDay } from "date-fns"

import { Button } from "@/components/ui/button"
import {
    ResponsiveDialog as Dialog,
    ResponsiveDialogContent as DialogContent,
    ResponsiveDialogDescription as DialogDescription,
    ResponsiveDialogFooter as DialogFooter,
    ResponsiveDialogHeader as DialogHeader,
    ResponsiveDialogTitle as DialogTitle,
    ResponsiveDialogTrigger as DialogTrigger,
} from "@/components/ui/responsive-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"

import { recordPayment } from "@/lib/actions/payments"

interface RecordPaymentDialogProps {
    employees: { id: string, full_name: string | null, role: string }[]
    projects: { id: string, name: string, award_date?: string | null, duration_days?: number | null }[]
}

function SubmitButton() {
    const { pending } = useFormStatus()

    return (
        <Button type="submit" disabled={pending} className="bg-primary hover:bg-primary-hover text-primary-foreground">
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Recording...
                </>
            ) : (
                "Record Payment"
            )}
        </Button>
    )
}

export function RecordPaymentDialog({ employees, projects }: RecordPaymentDialogProps) {
    const [open, setOpen] = useState(false)
    const [date, setDate] = useState<Date>(new Date())
    const [selectedProjectId, setSelectedProjectId] = useState<string>("none")
    const [error, setError] = useState<string | null>(null)

    const activeEmployees = employees.filter(e => e.role !== 'executive') // Filter out executives if needed

    // Find the selected project to enforce date constraints
    const selectedProject = projects.find(p => p.id === selectedProjectId)
    const projectStart = selectedProject?.award_date ? startOfDay(parseISO(selectedProject.award_date)) : null
    const projectEnd = projectStart && selectedProject?.duration_days ? addDays(projectStart, selectedProject.duration_days) : null

    async function action(formData: FormData) {
        setError(null)
        formData.set('payment_date', date.toISOString().split('T')[0])

        const result = await recordPayment(formData)

        if (result.success) {
            setOpen(false)
            setDate(new Date()) // Reset
        } else {
            setError(result.error || "Failed to record payment.")
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary-hover shadow-sm text-primary-foreground">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Record Payment
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Record a Payment</DialogTitle>
                    <DialogDescription>
                        Log a salary, bonus, overtime, or other payment to an employee.
                    </DialogDescription>
                </DialogHeader>

                <form action={action} className="space-y-4 pt-4">
                    {error && (
                        <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm border border-destructive/20">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="employee">Employee <span className="text-destructive">*</span></Label>
                            <Select name="employee_id" required>
                                <SelectTrigger id="employee" className="w-full">
                                    <SelectValue placeholder="Select an employee" />
                                </SelectTrigger>
                                <SelectContent className="max-h-[200px] w-[--radix-select-trigger-width]">
                                    {activeEmployees.map((emp) => (
                                        <SelectItem key={emp.id} value={emp.id} className="w-full">
                                            <span className="block truncate w-full max-w-[400px]">
                                                {emp.full_name || "Unknown"} ({emp.role})
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="project">Project (Optional)</Label>
                            <Select name="project_id" onValueChange={setSelectedProjectId} defaultValue="none">
                                <SelectTrigger id="project" className="w-full">
                                    <SelectValue placeholder="Select a project" />
                                </SelectTrigger>
                                <SelectContent className="w-[--radix-select-trigger-width]">
                                    <SelectItem value="none">None / Office</SelectItem>
                                    {projects.map((proj) => (
                                        <SelectItem key={proj.id} value={proj.id} className="w-full">
                                            <span className="block truncate w-full max-w-[400px]" title={proj.name}>
                                                {proj.name}
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="amount">Amount (LKR) <span className="text-destructive">*</span></Label>
                            <Input id="amount" name="amount" type="number" step="0.01" min="1" required placeholder="0.00" />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="date">Payment Date <span className="text-destructive">*</span></Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant={"outline"}
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !date && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {date ? format(date, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={date}
                                        onSelect={(d: Date | undefined) => d && setDate(d)}
                                        disabled={
                                            projectStart && projectEnd
                                                ? (day) => isBefore(startOfDay(day), projectStart) || isAfter(startOfDay(day), projectEnd)
                                                : false
                                        }
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="type">Payment Type <span className="text-destructive">*</span></Label>
                            <Select name="payment_type" defaultValue="salary">
                                <SelectTrigger id="type">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="salary">Salary</SelectItem>
                                    <SelectItem value="bonus">Bonus</SelectItem>
                                    <SelectItem value="overtime">Overtime</SelectItem>
                                    <SelectItem value="reimbursement">Reimbursement</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="method">Payment Method <span className="text-destructive">*</span></Label>
                            <Select name="payment_method" defaultValue="cash">
                                <SelectTrigger id="method">
                                    <SelectValue placeholder="Select method" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">Cash</SelectItem>
                                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                    <SelectItem value="cheque">Cheque</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="reference_no">Reference No. / Cheque No.</Label>
                            <Input id="reference_no" name="reference_no" placeholder="e.g. TRN-94943" />
                        </div>

                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea id="notes" name="notes" placeholder="Optional details..." className="resize-none h-20" />
                        </div>
                    </div>

                    <DialogFooter className="pt-4">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <SubmitButton />
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
