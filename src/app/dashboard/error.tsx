'use client' // Error components must be Client Components

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

export default function DashboardError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        console.error('Dashboard Error:', error)
        Sentry.captureException(error)
    }, [error])

    return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] w-full p-4 md:p-8 animate-fade-in-up">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden text-center">

                {/* Decorative Top Accent */}
                <div className="h-1.5 w-full bg-gradient-to-r from-rose-400 to-rose-500" />

                <div className="p-8 pb-10">
                    <div className="mx-auto h-16 w-16 bg-rose-50 rounded-2xl flex items-center justify-center mb-6 border border-rose-100/50 shadow-inner">
                        <AlertTriangle className="h-8 w-8 text-rose-500" />
                    </div>

                    <h2 className="text-xl font-bold text-slate-800 tracking-tight mb-2">
                        Something went wrong
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed mb-8">
                        We encountered an unexpected error while loading this module. Your sidebar and navigation are still working.
                    </p>

                    <div className="flex flex-col gap-3">
                        <button
                            onClick={() => reset()}
                            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-all shadow-sm active:scale-[0.98]"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Try again
                        </button>

                        <Link
                            href="/dashboard"
                            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium border border-slate-200 transition-all active:scale-[0.98]"
                        >
                            <Home className="h-4 w-4" />
                            Return to Control Center
                        </Link>
                    </div>

                    {error.digest && (
                        <p className="mt-6 text-[11px] font-mono text-slate-400">
                            Error ID: {error.digest}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}
