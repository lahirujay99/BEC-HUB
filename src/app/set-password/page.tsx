"use client";

import { useState } from "react";
import AuthLayout from "@/components/layout/AuthLayout";
import { setInitialPassword } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HardHat, Eye, EyeOff, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function SetPasswordPage() {
    const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
    const [message, setMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [password, setPassword] = useState("");

    // Strength calculation
    const getPasswordStrength = (pass: string) => {
        let strength = 0;
        if (pass.length > 5) strength += 1;
        if (pass.length > 7) strength += 1;
        if (/[A-Z]/.test(pass)) strength += 1;
        if (/[0-9]/.test(pass)) strength += 1;
        if (/[^A-Za-z0-9]/.test(pass)) strength += 1;
        return strength;
    };

    const strength = getPasswordStrength(password);
    const maxStrength = 5;

    async function handleSubmit(formData: FormData) {
        setStatus("loading");

        // Server action handles matching logic, but it's good practice here too
        const formPassword = formData.get("password") as string;
        const confirmPassword = formData.get("confirmPassword") as string;

        if (formPassword !== confirmPassword) {
            setStatus("error");
            setMessage("Passwords do not match.");
            return;
        }

        const { success, error } = await setInitialPassword(formData);

        if (success) {
            // Hard redirect to dashboard, clearing history so they don't back-button into the form
            window.location.href = "/dashboard";
        } else {
            setStatus("error");
            setMessage(error || "Failed to set password. Your link may have expired.");
        }
    }

    return (
        <AuthLayout>
            <div className="w-full max-w-sm space-y-8">

                {/* Logo Header */}
                <div className="text-center space-y-2">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-100 shadow-inner">
                        <HardHat className="h-7 w-7 text-indigo-700" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 mt-4">Welcome to BEC Hub</h1>
                    <p className="text-sm text-slate-500">
                        Your account is ready. Please set a password to continue.
                    </p>
                </div>

                <form action={handleSubmit} className="space-y-6">
                    {status === "error" && (
                        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg animate-in slide-in-from-top-2">
                            {message}
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="space-y-2 relative">
                            <Label htmlFor="password" className="text-slate-700">New Password</Label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    minLength={6}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={status === "loading"}
                                    className="h-11 pr-10 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500 transition-shadow"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>

                            {/* Internal Strength Meter */}
                            {password.length > 0 && (
                                <div className="flex gap-1 mt-2">
                                    {[...Array(maxStrength)].map((_, i) => (
                                        <div
                                            key={i}
                                            className={`h-1.5 w-full rounded-full transition-all duration-300 ${i < strength
                                                ? strength <= 2 ? 'bg-amber-400' : strength === 3 ? 'bg-blue-400' : 'bg-green-500'
                                                : 'bg-slate-100'
                                                }`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2 relative">
                            <Label htmlFor="confirmPassword" className="text-slate-700">Confirm Password</Label>
                            <div className="relative">
                                <Input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    minLength={6}
                                    disabled={status === "loading"}
                                    className="h-11 pr-10 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500 transition-shadow"
                                />
                            </div>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={status === "loading"}
                        className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
                    >
                        {status === "loading" ? (
                            <div className="flex items-center gap-2">
                                <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-white animate-spin" />
                                Saving...
                            </div>
                        ) : (
                            "Set Password & Continue"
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
        </AuthLayout>
    );
}
