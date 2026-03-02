"use client";

import { useState, useRef, useEffect, KeyboardEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { verifyResetCode, resendResetCode } from "./actions";
import { Button } from "@/components/ui/button";
import { HardHat, ArrowLeft, RefreshCw, KeyRound } from "lucide-react";
import Link from "next/link";

function VerifyCodeForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const email = searchParams.get("email");

    const [otp, setOtp] = useState(["", "", "", "", "", "", "", ""]);
    const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
    const [message, setMessage] = useState("");
    const [resendStatus, setResendStatus] = useState<"idle" | "loading" | "success">("idle");

    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        if (!email) {
            router.push("/forgot-password");
        } else {
            // Auto-focus the first input on mount if email exists
            if (inputRefs.current[0]) {
                inputRefs.current[0].focus();
            }
        }
    }, [email, router]);

    const handleChange = (index: number, value: string) => {
        // Only allow numbers
        if (value && !/^[0-9]+$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value.substring(value.length - 1); // Keep only the last typed character
        setOtp(newOtp);

        // Auto-advance
        if (value && index < 7 && inputRefs.current[index + 1]) {
            inputRefs.current[index + 1]?.focus();
        }

        // Auto-submit when fully filled
        if (value && index === 7 && newOtp.every((char) => char !== "")) {
            // Need a slight timeout to let state update before auto-submitting
            setTimeout(() => confirmOtp(newOtp.join("")), 50);
        }
    };

    const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            // Focus previous input on backspace if current is empty
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").trim();

        // Check if it's an 8 digit number
        if (/^[0-9]{8}$/.test(pastedData)) {
            const newOtp = pastedData.split("");
            setOtp(newOtp);
            // Auto-submit on successful paste
            setTimeout(() => confirmOtp(pastedData), 50);
        }
    };

    const confirmOtp = async (code: string) => {
        if (!email) return;
        setStatus("loading");
        setMessage("");

        try {
            const result = await verifyResetCode(email, code);
            if (result.success) {
                setStatus("success");
                // Redirect to set the new password securely
                router.push("/reset-password");
            } else {
                setStatus("error");
                setMessage(result.message || "Invalid or expired code.");
            }
        } catch (err) {
            setStatus("error");
            setMessage("An unexpected error occurred.");
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const code = otp.join("");
        if (code.length === 8) {
            confirmOtp(code);
        } else {
            setStatus("error");
            setMessage("Please enter all 8 digits.");
        }
    };

    const handleResend = async () => {
        if (!email) return;
        setResendStatus("loading");
        try {
            const result = await resendResetCode(email);
            if (result.success) {
                setResendStatus("success");
                setOtp(["", "", "", "", "", "", "", ""]);
                if (inputRefs.current[0]) inputRefs.current[0].focus();
                setTimeout(() => setResendStatus("idle"), 5000); // clear success msg after 5s
            } else {
                setStatus("error");
                setMessage(result.message || "Failed to resend code.");
                setResendStatus("idle");
            }
        } catch {
            setStatus("error");
            setMessage("Failed to resend code.");
            setResendStatus("idle");
        }
    };

    if (!email) return null; // Prevent flash during redirect if no email

    return (
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden z-10 p-8 space-y-8">
            {/* Logo Header */}
            <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-100 shadow-inner">
                    <KeyRound className="h-7 w-7 text-indigo-700" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mt-4">
                    Verify Code
                </h1>
                <p className="text-sm text-slate-500">
                    We sent an 8-digit code to <span className="font-medium text-slate-900">{email}</span>.
                </p>
            </div>

            {/* Form State */}
            <form onSubmit={handleSubmit} className="space-y-6">
                {status === "error" && (
                    <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg animate-in slide-in-from-top-2 text-center">
                        {message}
                    </div>
                )}
                {resendStatus === "success" && (
                    <div className="p-3 text-sm text-green-600 bg-green-50 border border-green-100 rounded-lg animate-in slide-in-from-top-2 text-center">
                        A new code has been sent!
                    </div>
                )}

                <div className="flex justify-center gap-1 sm:gap-2 my-8" onPaste={handlePaste}>
                    {otp.map((digit, index) => (
                        <input
                            key={index}
                            ref={(el) => { inputRefs.current[index] = el; }}
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            disabled={status === "loading" || status === "success"}
                            className={`w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-bold bg-slate-50 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all
                  ${status === "error" ? "border-red-300 bg-red-50" : "border-slate-200"}`}
                        />
                    ))}
                </div>

                <Button
                    type="submit"
                    disabled={status === "loading" || status === "success" || otp.join("").length < 8}
                    className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
                >
                    {status === "loading" || status === "success" ? (
                        <div className="flex items-center gap-2">
                            <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-white animate-spin" />
                            Verifying...
                        </div>
                    ) : (
                        "Verify Code"
                    )}
                </Button>

                <div className="flex flex-col items-center gap-4 pt-2">
                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={resendStatus === "loading" || status === "success"}
                        className="text-sm font-medium text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                        {resendStatus === "loading" ? (
                            <>
                                <RefreshCw className="h-4 w-4 animate-spin" />
                                Sending...
                            </>
                        ) : (
                            "Didn't receive a code? Resend"
                        )}
                    </button>
                    <Link
                        href="/forgot-password"
                        className="text-sm font-medium text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-2 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Use a different email
                    </Link>
                </div>
            </form>
        </div>
    );
}

export default function VerifyCodePage() {
    return (
        <div className="flex min-h-screen bg-slate-50 relative items-center justify-center p-4">
            {/* Background Decorators */}
            <div className="absolute top-0 w-full h-1/2 bg-indigo-900 z-0">
                <div className="absolute inset-0 opacity-20 bg-[url('/login-hero.png')] bg-cover bg-center mix-blend-overlay" />
            </div>

            <Suspense fallback={
                <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden z-10 p-8 flex justify-center items-center h-[400px]">
                    <div className="flex flex-col items-center gap-4">
                        <span className="h-8 w-8 rounded-full border-4 border-slate-200 border-t-indigo-600 animate-spin" />
                        <p className="text-sm text-slate-500 font-medium">Loading...</p>
                    </div>
                </div>
            }>
                <VerifyCodeForm />
            </Suspense>
        </div>
    );
}
