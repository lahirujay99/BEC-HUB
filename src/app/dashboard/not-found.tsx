import Link from 'next/link'
import { FileQuestion, Home } from 'lucide-react'

export default function DashboardNotFound() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] w-full p-4 md:p-8 animate-fade-in-up">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 text-center relative overflow-hidden">

                {/* Subtle Background Pattern */}
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                    <FileQuestion className="h-48 w-48 -rotate-12 translate-x-12 -translate-y-12" />
                </div>

                <div className="relative z-10 p-8 md:p-10">
                    <div className="mx-auto h-20 w-20 bg-indigo-50 rounded-2xl flex items-center justify-center mb-6">
                        <FileQuestion className="h-10 w-10 text-indigo-500" />
                    </div>

                    <h2 className="text-2xl font-bold text-slate-800 tracking-tight mb-3">
                        Module Not Found
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed mb-8">
                        The dashboard page or resource you are looking for does not exist. It may have been moved or removed.
                    </p>

                    <Link
                        href="/dashboard"
                        className="flex items-center justify-center gap-2 w-full px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-all shadow-md shadow-indigo-600/10 active:scale-[0.98]"
                    >
                        <Home className="h-[18px] w-[18px]" />
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    )
}
