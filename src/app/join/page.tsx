"use client";

import { useState, useRef, useEffect, KeyboardEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AuthLayout from "@/components/layout/AuthLayout";
import { verifyInviteCode } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HardHat, ArrowLeft } from "lucide-react";
import Link from "next/link";

function JoinForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const defaultEmail = searchParams.get("email") || "";

    const [email, setEmail] = useState(defaultEmail);
    const [otp, setOtp] = useState(["", "", "", "", "", "", "", ""]);
    const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
    const [message, setMessage] = useState("");

    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        // Focus email if empty, otherwise focus first OTP box
        if (!defaultEmail) {
            document.getElementById("email-input")?.focus();
        } else if (inputRefs.current[0]) {
            inputRefs.current[0].focus();
        }
    }, [defaultEmail]);

    const handleChange = (index: number, value: string) => {
        if (value && !/^[0-9a-zA-Z]+$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value.substring(value.length - 1).toUpperCase();
        setOtp(newOtp);

        // Auto-advance
        if (value && index < 7 && inputRefs.current[index + 1]) {
            inputRefs.current[index + 1]?.focus();
        }

        // Auto-submit
        if (value && index === 7 && newOtp.every((char) => char !== "") && email) {
            setTimeout(() => confirmOtp(email, newOtp.join("")), 50);
        }
    };

    const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").trim().toUpperCase();

        // Check if it's 8 characters
        if (/^[0-9A-Z]{8}$/.test(pastedData)) {
            const newOtp = pastedData.split("");
            setOtp(newOtp);
            if (email) setTimeout(() => confirmOtp(email, pastedData), 50);
        }
    };

    const confirmOtp = async (userEmail: string, code: string) => {
        setStatus("loading");
        setMessage("");

        try {
            const result = await verifyInviteCode(userEmail, code);
            if (result.success) {
                setStatus("success");
                router.push("/set-password"); // Different destination than forgot-password flow
            } else {
                setStatus("error");
                setMessage(result.message || "Invalid or expired invitation code.");
            }
        } catch (err) {
            setStatus("error");
            setMessage("An unexpected error occurred.");
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const code = otp.join("");
        if (!email) {
            setStatus("error");
            setMessage("Email is required.");
            return;
        }
        if (code.length === 8) {
            confirmOtp(email, code);
        } else {
            setStatus("error");
            setMessage("Please enter all 8 characters.");
        }
    };

    return (
        <div className="w-full max-w-sm space-y-8">
            {/* Logo Header */}
            <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 shadow-inner">
                    <HardHat className="h-7 w-7 text-indigo-700" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mt-4">
                    Accept Invitation
                </h1>
                <p className="text-sm text-slate-500">
                    Enter the email address the invite was sent to, and the 8-digit code.
                </p>
            </div>

            {/* Form State */}
            <form onSubmit={handleSubmit} className="space-y-6">
                {status === "error" && (
                    <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg animate-in slide-in-from-top-2 text-center">
                        {message}
                    </div>
                )}

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email-input">Email Address</Label>
                        <Input
                            id="email-input"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            disabled={status === "loading" || status === "success"}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Invitation Code</Label>
                        <div className="flex justify-center gap-1 sm:gap-2" onPaste={handlePaste}>
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={(el) => { inputRefs.current[index] = el; }}
                                    type="text"
                                    inputMode="text"
                                    autoComplete="one-time-code"
                                    maxLength={1}
                                    value={digit}
                                    onChange={(e) => handleChange(index, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(index, e)}
                                    disabled={status === "loading" || status === "success"}
                                    className={`w-10 h-12 text-center text-xl font-bold bg-slate-50 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all uppercase
                      ${status === "error" ? "border-red-300 bg-red-50" : "border-slate-200"}`}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <Button
                    type="submit"
                    disabled={status === "loading" || status === "success" || otp.join("").length < 8 || !email}
                    className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
                >
                    {status === "loading" || status === "success" ? (
                        <div className="flex items-center gap-2">
                            <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-white animate-spin" />
                            Verifying...
                        </div>
                    ) : (
                        "Join System"
                    )}
                </Button>

                <div className="text-center pt-2">
                    <Link
                        href="/login"
                        className="text-sm font-medium text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-2 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to sign in
                    </Link>
                </div>
            </form>
        </div>
    );
}

export default function JoinPage() {
    return (
        <AuthLayout>
            <Suspense fallback={
                <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-indigo-600 animate-spin" />
                    Loading...
                </div>
            }>
                <JoinForm />
            </Suspense>
        </AuthLayout>
    );
}
