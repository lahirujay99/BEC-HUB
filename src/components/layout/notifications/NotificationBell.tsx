'use client'

import { useState, useEffect } from 'react'
import { Bell, Check } from 'lucide-react'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { getUnreadNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '@/lib/actions/notifications'
import { formatDistanceToNow } from 'date-fns'
import { createClient } from '@/utils/supabase/client'

interface Notification {
    id: string
    title: string
    message: string
    is_read: boolean
    created_at: string
    link_url?: string
}

export function NotificationBell() {
    const router = useRouter()
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [isOpen, setIsOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    // Fetch initial notifications
    const fetchNotifications = async () => {
        setIsLoading(true)
        const res = await getUnreadNotifications()
        if (res.success && res.data) {
            setNotifications(res.data)
        }
        setIsLoading(false)
    }

    // Refresh when popover opens
    useEffect(() => {
        if (isOpen) {
            fetchNotifications()
        }
    }, [isOpen])

    // Also fetch once on mount
    useEffect(() => {
        fetchNotifications()
    }, [])

    // Supabase Real-time Subscription
    useEffect(() => {
        const supabase = createClient()

        let channel: ReturnType<typeof supabase.channel>

        const setupRealtime = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            channel = supabase
                .channel('notifications-realtime')
                .on(
                    'postgres_changes',
                    {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'notifications',
                        filter: `profile_id=eq.${user.id}`
                    },
                    (payload) => {
                        // Optimistically Prepend the new notification
                        setNotifications(prev => [payload.new as Notification, ...prev])
                    }
                )
                .subscribe()
        }

        setupRealtime()

        return () => {
            if (channel) {
                supabase.removeChannel(channel)
            }
        }
    }, [])

    const unreadCount = notifications.length // We only fetch unread anyway, but good for badge

    const handleMarkAllAsRead = async () => {
        // Optimistic UI update
        setNotifications([])
        await markAllNotificationsAsRead()
    }

    const handleMarkAsRead = async (id: string, url?: string) => {
        // Optimistic UI update
        setNotifications(notifications.filter(n => n.id !== id))
        await markNotificationAsRead(id)

        if (url) {
            router.push(url)
        }
    }

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <button
                    className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                    aria-label="Notifications"
                >
                    <Bell className="h-5 w-5" />
                    {/* Status indicator dot for unread notifications */}
                    {unreadCount > 0 && (
                        <span className="absolute right-2 top-2 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-rose-500 ring-2 ring-white">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75"></span>
                        </span>
                    )}
                </button>
            </PopoverTrigger>

            <PopoverContent align="end" className="w-[380px] p-0 shadow-xl border-slate-200" sideOffset={8}>
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/50 rounded-t-xl">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900">Notifications</h3>
                        {unreadCount > 0 && (
                            <span className="flex items-center justify-center rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">
                                {unreadCount} new
                            </span>
                        )}
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={handleMarkAllAsRead}
                            className="text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1"
                        >
                            <Check className="h-3 w-3" /> Clear all
                        </button>
                    )}
                </div>

                <div className="max-h-[400px] overflow-y-auto overflow-x-hidden pt-1 pb-2">
                    {isLoading ? (
                        <div className="py-8 text-center text-sm text-slate-500">Loading notifications...</div>
                    ) : notifications.length === 0 ? (
                        <div className="py-12 text-center flex flex-col items-center justify-center">
                            <Bell className="h-10 w-10 text-slate-200 mb-3" />
                            <p className="text-sm font-medium text-slate-900">All caught up!</p>
                            <p className="text-xs text-slate-500 mt-1">You have no new notifications.</p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100 pb-1">
                            {notifications.map((notification) => {
                                let timeAgo = ''
                                try { timeAgo = formatDistanceToNow(new Date(notification.created_at), { addSuffix: true }) } catch (e) { }

                                return (
                                    <li
                                        key={notification.id}
                                        className="group relative px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer bg-indigo-50/30"
                                        onClick={() => handleMarkAsRead(notification.id, notification.link_url)}
                                    >
                                        <div className="flex items-start gap-3 w-full">
                                            <div className="mt-1 shrink-0">
                                                <div className="h-2 w-2 rounded-full bg-indigo-600 mt-1.5" />
                                            </div>

                                            <div className="flex-1 min-w-0 pr-6">
                                                <p className="text-sm font-medium text-slate-900 truncate">
                                                    {notification.title}
                                                </p>
                                                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 pr-2">
                                                    {notification.message}
                                                </p>
                                                <p className="text-[10px] font-medium text-slate-400 mt-1.5 uppercase tracking-wider">
                                                    {timeAgo}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Mark as read action */}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                handleMarkAsRead(notification.id)
                                            }}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 opacity-0 hover:bg-emerald-50 hover:text-emerald-600 group-hover:opacity-100 transition-all focus:opacity-100"
                                            aria-label="Mark as read"
                                        >
                                            <Check className="h-4 w-4" />
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>
            </PopoverContent>
        </Popover >
    )
}
