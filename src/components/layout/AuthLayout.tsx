import { HardHat } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";

interface AuthLayoutProps {
    children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen">
            {/* LEFT SIDE: Hero Image with Overlay */}
            <div
                className="hidden lg:flex w-1/2 relative bg-cover bg-center"
                style={{ backgroundImage: "url('/login-hero.png')" }}
            >
                {/* Dark Overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#0F1729]/85 via-[#0F1729]/75 to-[#1B3A6B]/60" />

                {/* Branding Content - Centered */}
                <div className="relative z-10 p-12 flex flex-col items-center justify-center h-full text-center">
                    {/* Logo */}
                    <div className="flex items-center gap-3 mb-8">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm">
                            <HardHat className="h-6 w-6 text-white" />
                        </div>
                    </div>

                    {/* Title */}
                    <div className="space-y-4">
                        <div>
                            <h1 className="text-4xl font-bold font-heading text-white tracking-tight">
                                BRIANS ENGINEERING
                            </h1>
                            <h2 className="text-3xl font-light text-[#5B8CC9] tracking-wide">
                                CENTRAL HUB
                            </h2>
                        </div>
                        <p className="text-slate-300 text-sm max-w-md mx-auto">
                            Secure Operations Portal for Pipe Layering Contract Management
                        </p>
                        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mt-4">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                            System Online
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT SIDE: Content Area */}
            <div className="flex-1 flex flex-col bg-white">
                {/* Mobile Branding (only visible on small screens) */}
                <div className="lg:hidden p-6 pb-0">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B3A6B]/10">
                            <HardHat className="h-5 w-5 text-[#1B3A6B]" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-slate-900 leading-tight">
                                BEC HUB
                            </h1>
                            <p className="text-xs text-slate-500">Secure Portal</p>
                        </div>
                    </div>
                </div>

                <div className="flex-1 flex items-center justify-center p-6 sm:p-8">
                    <div className="w-full max-w-sm">
                        {children}
                    </div>
                </div>

                {/* Footer Link */}
                <div className="py-6 px-8 text-center text-sm text-slate-500 bg-white">
                    Need help? <Link href="/support" className="text-[#1B3A6B] hover:text-[#234B87] font-medium transition-colors">Contact Support</Link>
                </div>
            </div>
        </div>
    );
}
