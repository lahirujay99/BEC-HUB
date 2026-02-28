'use server'

import { createClient } from '@/utils/supabase/server'
import { subDays, startOfDay } from 'date-fns'
import { createNotification } from './notifications'

/**
 * Generates an activity digest for the last 7 days and
 * creates a notification/logs it for the executive team.
 * 
 * In a real production environment, this would be:
 * 1. Triggered by a cron job (e.g. Vercel Cron or Supabase pg_cron)
 * 2. Sent via an email provider (Resend, SendGrid)
 * 
 * For this implementation, we will compile the report and
 * send it as a high-priority system notification to all executives.
 */
export async function generateWeeklyDigest() {
    const supabase = await createClient()

    // 1. Get timeframe (Last 7 days)
    const sevenDaysAgo = startOfDay(subDays(new Date(), 7)).toISOString()

    // 2. Fetch metrics
    const [
        { data: newLogs },
        { data: newProjects },
        { data: completedTasks },
        { count: newUsers }
    ] = await Promise.all([
        supabase.from('daily_logs').select('id, project_id, projects(name)').gte('created_at', sevenDaysAgo),
        supabase.from('projects').select('id, name').gte('created_at', sevenDaysAgo),
        supabase.from('project_tasks').select('id, name, projects(name)').gte('updated_at', sevenDaysAgo).eq('status', 'completed'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', sevenDaysAgo)
    ])

    // 3. Compile summary text
    let summaryText = `Weekly Digest for the past 7 days:\n\n`
    summaryText += `📊 **Key Metrics:**\n`
    summaryText += `- ${newLogs?.length || 0} new daily logs recorded\n`
    summaryText += `- ${newProjects?.length || 0} new projects started\n`
    summaryText += `- ${completedTasks?.length || 0} tasks marked as completed\n`
    summaryText += `- ${newUsers || 0} new team members added\n\n`

    // Group active projects
    if (newLogs && newLogs.length > 0) {
        summaryText += `🏗️ **Most Active Projects:**\n`
        const projectActivity: Record<string, number> = {}
        newLogs.forEach(log => {
            // @ts-expect-error - Join type dynamic
            const pName = log.projects?.name || 'Unknown'
            projectActivity[pName] = (projectActivity[pName] || 0) + 1
        })

        Object.entries(projectActivity)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3)
            .forEach(([name, count]) => {
                summaryText += `- ${name}: ${count} logs\n`
            })
    }

    // 4. Find all executives to send to
    const { data: executives } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('role', ['executive'])

    if (!executives || executives.length === 0) {
        return { success: false, message: 'No executives found to send digest.' }
    }

    // 5. Send as System Notifications
    const notificationPromises = executives.map(exec =>
        createNotification(
            exec.id,
            'Weekly Activity Digest',
            summaryText,
            'system',
            'digest_report',
            '/dashboard/activity' // Link them to the full activity page
        )
    )

    await Promise.all(notificationPromises)

    return {
        success: true,
        message: `Digest generated and sent to ${executives.length} executives.`,
        data: summaryText
    }
}
