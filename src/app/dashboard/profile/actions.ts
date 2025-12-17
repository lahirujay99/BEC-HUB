'use server'

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { formatISO } from "date-fns"

const profileSchema = z.object({
    full_name: z.string().min(2, "Name must be at least 2 characters"),
})

export type ProfileState = {
    message?: string
    error?: string
    success?: boolean
}

export async function updateProfile(prevState: ProfileState, formData: FormData): Promise<ProfileState> {
    const supabase = await createClient()

    // 1. Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return { error: 'Not authenticated' }
    }

    // 2. Validation
    const validatedFields = profileSchema.safeParse({
        full_name: formData.get('full_name'),
    })

    if (!validatedFields.success) {
        return { error: validatedFields.error.flatten().fieldErrors.full_name?.[0] || 'Invalid data' }
    }

    // 3. Update DB
    const { error } = await supabase
        .from('profiles')
        .upsert({
            id: user.id,
            full_name: validatedFields.data.full_name,
            email: user.email,
            updated_at: formatISO(new Date())
        })

    if (error) {
        console.error('Profile update error:', error)
        return { error: `Failed to update profile: ${error.message}` }
    }

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/profile')

    return { success: true, message: 'Profile updated successfully' }
}
