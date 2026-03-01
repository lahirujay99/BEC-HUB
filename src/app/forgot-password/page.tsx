"use client";

import { useState } from "react";
import { requestPasswordReset } from "./actions";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HardHat, ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(formData: FormData) {
    setStatus("loading");
    try {
      const email = formData.get("email") as string;
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/api/auth/callback?next=/reset-password`,
      });

      if (error) {
        console.error("Client Reset Error:", error.message);
      } else {
        // Securely log the request on the server
        await requestPasswordReset(formData);
      }

      // Always show success to prevent email enumeration, whether it errors or not
      setStatus("success");
      setMessage("If this email is registered, a reset link has been sent.");
    } catch (err) {
      setStatus("error");
      setMessage("An unexpected error occurred. Please try again.");
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50 relative items-center justify-center p-4">
      {/* Background Decorators */}
      <div className="absolute top-0 w-full h-1/2 bg-indigo-900 z-0">
        <div className="absolute inset-0 opacity-20 bg-[url('/login-hero.png')] bg-cover bg-center mix-blend-overlay" />
      </div>

      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden z-10 p-8 space-y-8">
        {/* Logo Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-100 shadow-inner">
            <HardHat className="h-7 w-7 text-indigo-700" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-4">
            Reset Password
          </h1>
          <p className="text-sm text-slate-500">
            Enter your email and we'll send you a secure reset link.
          </p>
        </div>

        {/* Success State */}
        {status === "success" ? (
          <div className="space-y-6 text-center animate-in fade-in zoom-in duration-300">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <MailCheck className="h-8 w-8 text-green-600" />
            </div>
            <div className="space-y-2 text-slate-600 px-4 text-sm">
              <p>Check your inbox.</p>
              <p>{message}</p>
              <p className="text-xs text-slate-400 mt-4">
                Also check your spam folder if you do not see it within a few
                minutes.
              </p>
            </div>
            <Button
              asChild
              className="w-full mt-4 bg-slate-100 hover:bg-slate-200 text-slate-900 border-0 h-11"
            >
              <Link href="/login">Return to sign in</Link>
            </Button>
          </div>
        ) : (
          /* Form State */
          <form action={handleSubmit} className="space-y-6">
            {status === "error" && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg animate-in slide-in-from-top-2">
                {message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700">
                Email address
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="auditor@waterboard.gov"
                required
                disabled={status === "loading"}
                className="h-11 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500 transition-shadow"
              />
            </div>

            <Button
              type="submit"
              disabled={status === "loading"}
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
            >
              {status === "loading" ? (
                <div className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-white animate-spin" />
                  Sending...
                </div>
              ) : (
                "Send reset instructions"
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
        )}
      </div>
    </div>
  );
}
