'use client' // Error components must be Client Components

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'
import { AlertCircle, RefreshCw, Layers } from 'lucide-react'
import Link from 'next/link'

export default function ProjectError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    useEffect(() => {
        console.error('Project Level Error:', error)
        Sentry.captureException(error)
    }, [error])

    return (
        <div className="w-full h-full min-h-[50vh] flex flex-col items-center justify-center animate-fade-in-up p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden text-center">

                {/* Decorative Top Accent */}
                <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 to-amber-500" />

                <div className="p-8 pb-10">
                    <div className="mx-auto h-16 w-16 bg-amber-50 rounded-2xl flex items-center justify-center mb-6 border border-amber-100/50 shadow-inner">
                        <AlertCircle className="h-8 w-8 text-amber-500" />
                    </div>

                    <h2 className="text-lg font-bold text-slate-800 tracking-tight mb-2">
                        Unable to load section
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed mb-8 px-4">
                        An error occurred while loading this part of the project. The rest of the project data is still available.
                    </p>

                    <div className="flex flex-col gap-3">
                        <button
                            onClick={() => reset()}
                            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-amber-500 hover:bg-amber-600 focus:ring-4 focus:ring-amber-500/20 text-white rounded-xl font-medium transition-all shadow-sm active:scale-[0.98]"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Try again
                        </button>

                        <Link
                            href="/dashboard/projects"
                            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium border border-slate-200 transition-all active:scale-[0.98]"
                        >
                            <Layers className="h-4 w-4" />
                            View all projects
                        </Link>
                    </div>

                    {error.digest && (
                        <p className="mt-6 text-[10px] font-mono text-slate-400">
                            Error ID: {error.digest}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}
