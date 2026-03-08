'use client' // Error components must be Client Components

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        console.error('Global Application Error:', error)
        Sentry.captureException(error)
    }, [error])

    return (
        <html lang="en">
            <body className="antialiased bg-slate-50 font-sans text-slate-900 min-h-screen flex items-center justify-center p-4">
                <div className="w-full max-w-md animate-in fade-in zoom-in duration-300">
                    <div className="bg-white p-8 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col items-center text-center">

                        {/* Visual Header */}
                        <div className="h-20 w-20 bg-rose-50 rounded-full flex items-center justify-center mb-6 ring-8 ring-rose-50/50">
                            <AlertTriangle className="h-10 w-10 text-rose-500" />
                        </div>

                        {/* Error Content */}
                        <h1 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">
                            System Error
                        </h1>
                        <p className="text-sm text-slate-500 mb-8 leading-relaxed px-4">
                            A critical error occurred while loading this page. Our team has been notified. Please try reloading the application.
                        </p>

                        {/* Actions */}
                        <div className="w-full space-y-3 flex flex-col pt-2 border-t border-slate-100">
                            <button
                                onClick={() => reset()}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-all shadow-sm shadow-indigo-600/20 active:scale-[0.98]"
                            >
                                <RefreshCw className="h-4 w-4" />
                                Try again
                            </button>

                            <Link
                                href="/dashboard"
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium transition-all border border-slate-200 active:scale-[0.98]"
                            >
                                <Home className="h-4 w-4" />
                                Return to Dashboard
                            </Link>
                        </div>

                        {/* Technical Digest (for support) */}
                        {error.digest && (
                            <p className="mt-8 text-[10px] font-mono text-slate-400">
                                Error ID: {error.digest}
                            </p>
                        )}

                    </div>
                </div>
            </body>
        </html>
    )
}
