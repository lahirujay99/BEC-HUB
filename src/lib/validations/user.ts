import { z } from "zod"

export const UserSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal('')),
    fullName: z.string().min(2, "Full name must be at least 2 characters"),
    role: z.enum(['super_admin', 'editor', 'auditor', 'executive', 'laborer']),
    projectIds: z.array(z.string()).optional(),
    phone: z.string().optional(),
    nic_number: z.string().optional(),
    address: z.string().optional(),
    department_id: z.string().optional(),
    designation_id: z.string().optional(),
    employment_type: z.enum(['permanent', 'contract', 'casual', 'intern']).optional().default('permanent')
}).refine(
    (data) => {
        if (data.role === 'laborer') {
            return !!data.password && data.password.length >= 6;
        }
        return true;
    },
    { message: "Temporary password is required for Laborer accounts (min 6 chars)", path: ["password"] }
)

export const DepartmentSchema = z.object({
    name: z.string().min(2, "Department name requires at least 2 characters"),
    code: z.string().optional(),
    description: z.string().optional(),
    is_active: z.boolean().default(true)
})

export const DesignationSchema = z.object({
    title: z.string().min(2, "Designation title requires at least 2 characters"),
    level: z.string().optional(),
    description: z.string().optional(),
    is_active: z.boolean().default(true)
})

export const LeaveTypeSchema = z.object({
    name: z.string().min(2, "Leave type name requires at least 2 characters"),
    default_days_per_year: z.number().min(0, "Days cannot be negative"),
    color: z.string().optional(),
    is_active: z.boolean().default(true)
})

export const PaymentSchema = z.object({
    employee_id: z.string().uuid("Invalid employee ID"),
    project_id: z.string().uuid("Invalid project ID").optional().nullable(),
    amount: z.number().positive("Amount must be positive"),
    payment_type: z.enum(['salary', 'bonus', 'reimbursement', 'overtime', 'other']),
    payment_method: z.enum(['cash', 'bank_transfer', 'cheque', 'other']),
    payment_date: z.string(),
    reference_no: z.string().optional(),
    notes: z.string().optional()
})

export const AdvanceSchema = z.object({
    employee_id: z.string().uuid("Invalid employee ID"),
    project_id: z.string().uuid("Invalid project ID").optional().nullable(),
    amount: z.number().positive("Amount must be positive"),
    notes: z.string().optional()
})
