import { Loader2, Lock } from "lucide-react"

export function SignOutOverlay({ isVisible }: { isVisible: boolean }) {
  if (!isVisible) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/40 backdrop-blur-md transition-opacity duration-300">
      <div className="flex flex-col items-center justify-center p-8 bg-white/95 rounded-2xl shadow-2xl border border-indigo-100 max-w-sm w-full mx-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-indigo-500 rounded-full blur-md opacity-40 animate-pulse" />
          <div className="relative bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-full p-4 text-white shadow-xl ring-4 ring-white">
            <Lock className="w-8 h-8" />
          </div>
        </div>
        
        <h2 className="text-2xl font-semibold text-slate-900 mb-2">
          Securing Session
        </h2>
        <p className="text-sm text-slate-500 mb-8 text-center px-4 leading-relaxed">
          Please wait while we safely terminate your connection to the enterprise workspace.
        </p>
        
        <div className="flex items-center gap-3 text-indigo-600 font-medium bg-indigo-50 px-6 py-3 rounded-full">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Locking workspace...</span>
        </div>
      </div>
    </div>
  )
}
