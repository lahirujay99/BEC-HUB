'use client'

import Link from 'next/link'
import { FolderSearch, Layers, ArrowLeft } from 'lucide-react'

export default function ProjectNotFound() {
    return (
        <div className="w-full h-full min-h-[60vh] flex flex-col items-center justify-center animate-fade-in-up p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden text-center relative">

                {/* Subtle Background Pattern */}
                <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                    <FolderSearch className="h-40 w-40 -rotate-12 translate-x-10 -translate-y-10" />
                </div>

                <div className="relative z-10 p-8 pb-10">
                    <div className="mx-auto h-20 w-20 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6 border border-indigo-100/50">
                        <FolderSearch className="h-10 w-10 text-indigo-500" />
                    </div>

                    <h2 className="text-xl font-bold text-slate-800 tracking-tight mb-2">
                        Project or Section Not Found
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed mb-8 px-4">
                        We couldn't find the project or the specific section you requested. It may have been deleted, or you might not have access to it.
                    </p>

                    <div className="flex flex-col gap-3">
                        <button
                            onClick={() => window.history.back()}
                            className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-all shadow-md shadow-indigo-600/10 active:scale-[0.98]"
                        >
                            <ArrowLeft className="h-[18px] w-[18px]" />
                            Go Back
                        </button>
                        <Link
                            href="/dashboard/projects"
                            className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-medium border border-slate-200 transition-all active:scale-[0.98]"
                        >
                            <Layers className="h-[18px] w-[18px]" />
                            Return to Projects List
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
