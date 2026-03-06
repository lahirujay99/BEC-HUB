import Link from 'next/link'
import { SearchX, Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
            {/* Decorative background elements */}
            <div className="absolute top-0 w-full h-96 bg-gradient-to-b from-indigo-50/50 to-transparent pointer-events-none" />

            <div className="w-full max-w-md relative z-10 animate-fade-in-up">
                <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col items-center text-center">

                    {/* Icon Area */}
                    <div className="relative mb-8">
                        <div className="absolute inset-0 bg-indigo-100 rounded-full blur-xl opacity-50 animate-pulse" />
                        <div className="relative h-24 w-24 bg-white rounded-full flex items-center justify-center border-4 border-indigo-50 shadow-sm">
                            <SearchX className="h-10 w-10 text-indigo-500" />
                        </div>
                    </div>

                    {/* Text Content */}
                    <div className="space-y-3 mb-8">
                        <h1 className="text-7xl font-black text-slate-900 tracking-tighter">
                            404
                        </h1>
                        <h2 className="text-xl font-semibold text-slate-800 tracking-tight">
                            Page not found
                        </h2>
                        <p className="text-sm text-slate-500 leading-relaxed max-w-[16rem] mx-auto">
                            We couldn't find the page you're looking for. It might have been moved or doesn't exist.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="w-full grid gap-3 pt-6 border-t border-slate-100">
                        <Link
                            href="/dashboard"
                            className="flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-all shadow-md shadow-indigo-600/20 active:scale-[0.98] group"
                        >
                            <Home className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
                            Go to Dashboard
                        </Link>

                        <Link
                            href="/login"
                            className="flex items-center justify-center gap-2 px-5 py-3 bg-white hover:bg-slate-50 text-slate-600 rounded-xl font-medium transition-all border border-slate-200 active:scale-[0.98] group"
                        >
                            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                            Back to Login
                        </Link>
                    </div>

                </div>

                {/* Footer info */}
                <div className="mt-8 text-center text-xs text-slate-400 font-medium">
                    BEC-HUB &copy; {new Date().getFullYear()}
                </div>
            </div>
        </div>
    )
}
