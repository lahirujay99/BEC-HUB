'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { createLogger } from "@/lib/logger";
const logger = createLogger("notifications");


// Fetch unread notifications for the current user
export async function getUnreadNotifications() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, data: [] }

    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('profile_id', user.id)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(20)

    if (error) {
        logger.error({ err: error }, 'Error fetching notifications:')
        return { success: false, data: [] }
    }

    return { success: true, data }
}

// Mark a single notification as read
export async function markNotificationAsRead(notificationId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: "Unauthorized" }

    const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('profile_id', user.id)

    if (error) {
        logger.error({ err: error }, 'Error marking notification as read:')
        return { success: false, error: error.message }
    }

    revalidatePath('/dashboard', 'layout')
    return { success: true }
}

// Mark all notifications as read for the current user
export async function markAllNotificationsAsRead() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false }

    const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('profile_id', user.id)
        .eq('is_read', false)

    if (error) {
        logger.error({ err: error }, 'Error marking all notifications as read:')
        return { success: false, error: error.message }
    }

    revalidatePath('/dashboard', 'layout')
    return { success: true }
}

// Create a notification (Utility for other server actions)
export async function createNotification(
    profileId: string,
    title: string,
    message: string,
    entityType?: string,
    entityId?: string,
    linkUrl?: string
) {
    const supabase = await createClient()

    const { error } = await supabase
        .from('notifications')
        .insert({
            profile_id: profileId,
            title,
            message,
            entity_type: entityType,
            entity_id: entityId,
            link_url: linkUrl
        })

    if (error) {
        logger.error({ err: error }, 'Error creating notification:')
        return { success: false, error: error.message }
    }

    return { success: true }
}

// Delete a single notification
export async function deleteNotification(notificationId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { success: false, error: "Unauthorized" }

    const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('profile_id', user.id)

    if (error) {
        logger.error({ err: error }, 'Error deleting notification:')
        return { success: false, error: error.message }
    }

    revalidatePath('/dashboard', 'layout')
    return { success: true }
}
