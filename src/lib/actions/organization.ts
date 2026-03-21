'use server'

import { createClient as createServerClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { logAuditAction } from "@/lib/audit"
import { DepartmentSchema, DesignationSchema } from "@/lib/validations/user"
import { createLogger } from "@/lib/logger";
const logger = createLogger("organization");


// --- DEPARTMENTS ---

export async function createDepartment(formData: FormData) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        const name = formData.get('name') as string
        const code = formData.get('code') as string
        const description = formData.get('description') as string
        const is_active = formData.get('is_active') === 'on' || formData.get('is_active') === 'true'

        const validated = DepartmentSchema.safeParse({ name, code: code || undefined, description: description || undefined, is_active })
        if (!validated.success) return { success: false, message: validated.error.issues[0].message }

        const { data, error } = await supabase
            .from('departments')
            .insert({ name, code: code || null, description, is_active })
            .select('id').single()

        if (error) {
            if (error.code === '23505') return { success: false, message: "Department code must be unique" }
            throw error
        }

        await logAuditAction({
            action: 'CREATE',
            entityType: 'department',
            entityId: data.id,
            changes: { name, code, description, is_active }
        })

        revalidatePath('/dashboard/settings')
        return { success: true, message: "Department created successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Create Department Error:")
        return { success: false, message: error.message || "Failed to create department" }
    }
}

export async function updateDepartment(id: string, formData: FormData) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        const name = formData.get('name') as string
        const code = formData.get('code') as string
        const description = formData.get('description') as string
        const is_active = formData.get('is_active') === 'on' || formData.get('is_active') === 'true'

        const validated = DepartmentSchema.safeParse({ name, code: code || undefined, description: description || undefined, is_active })
        if (!validated.success) return { success: false, message: validated.error.issues[0].message }

        const { error } = await supabase
            .from('departments')
            .update({ name, code: code || null, description, is_active })
            .eq('id', id)

        if (error) {
            if (error.code === '23505') return { success: false, message: "Department code must be unique" }
            throw error
        }

        await logAuditAction({
            action: 'UPDATE',
            entityType: 'department',
            entityId: id,
            changes: { name, code, description, is_active }
        })

        revalidatePath('/dashboard/settings')
        // Also revalidate HR since directory uses departments
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Department updated successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Update Department Error:")
        return { success: false, message: error.message || "Failed to update department" }
    }
}

export async function deleteDepartment(id: string) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        // In a real app we might 'soft delete', but since is_active is boolean, let's just delete
        // However, if there are foreign keys, delete will fail. The user would need to just mark it inactive.
        const { error } = await supabase
            .from('departments')
            .delete()
            .eq('id', id)

        if (error) {
            // Handle foreign key constraint violation
            if (error.code === '23503') return { success: false, message: "Cannot delete department because it is assigned to users. Deactivate it instead." }
            throw error
        }

        await logAuditAction({
            action: 'DELETE',
            entityType: 'department',
            entityId: id
        })

        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Department deleted successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Delete Department Error:")
        return { success: false, message: error.message || "Failed to delete department" }
    }
}

// --- DESIGNATIONS ---

export async function createDesignation(formData: FormData) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        const title = formData.get('title') as string
        const level = formData.get('level') as string
        const description = formData.get('description') as string
        const is_active = formData.get('is_active') === 'on' || formData.get('is_active') === 'true'

        const validated = DesignationSchema.safeParse({ title, level: level || undefined, description: description || undefined, is_active })
        if (!validated.success) return { success: false, message: validated.error.issues[0].message }

        const { data, error } = await supabase
            .from('designations')
            .insert({ title, level, description, is_active })
            .select('id').single()

        if (error) throw error

        await logAuditAction({
            action: 'CREATE',
            entityType: 'designation',
            entityId: data.id,
            changes: { title, level, description, is_active }
        })

        revalidatePath('/dashboard/settings')
        return { success: true, message: "Designation created successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Create Designation Error:")
        return { success: false, message: error.message || "Failed to create designation" }
    }
}

export async function updateDesignation(id: string, formData: FormData) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        const title = formData.get('title') as string
        const level = formData.get('level') as string
        const description = formData.get('description') as string
        const is_active = formData.get('is_active') === 'on' || formData.get('is_active') === 'true'

        const validated = DesignationSchema.safeParse({ title, level: level || undefined, description: description || undefined, is_active })
        if (!validated.success) return { success: false, message: validated.error.issues[0].message }

        const { error } = await supabase
            .from('designations')
            .update({ title, level, description, is_active })
            .eq('id', id)

        if (error) throw error

        await logAuditAction({
            action: 'UPDATE',
            entityType: 'designation',
            entityId: id,
            changes: { title, level, description, is_active }
        })

        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Designation updated successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Update Designation Error:")
        return { success: false, message: error.message || "Failed to update designation" }
    }
}

export async function deleteDesignation(id: string) {
    try {
        const supabase = await createServerClient()

        // Editor check
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error("Unauthorized")

        const { data: userProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
        if (!['editor', 'super_admin'].includes(userProfile?.role || '')) throw new Error("Insufficient permissions")

        const { error } = await supabase
            .from('designations')
            .delete()
            .eq('id', id)

        if (error) {
            // Handle foreign key constraint violation
            if (error.code === '23503') return { success: false, message: "Cannot delete designation because it is assigned to users. Deactivate it instead." }
            throw error
        }

        await logAuditAction({
            action: 'DELETE',
            entityType: 'designation',
            entityId: id
        })

        revalidatePath('/dashboard/settings')
        revalidatePath('/dashboard/hr')
        return { success: true, message: "Designation deleted successfully" }
    } catch (error: any) {
        logger.error({ err: error }, "Delete Designation Error:")
        return { success: false, message: error.message || "Failed to delete designation" }
    }
}
