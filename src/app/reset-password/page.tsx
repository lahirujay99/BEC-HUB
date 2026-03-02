"use client";

import { useState } from "react";
import AuthLayout from "@/components/layout/AuthLayout";
import { updatePassword } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HardHat, Eye, EyeOff, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");

  // Simple strength check
  const strength = Math.min(
    (password.length > 7 ? 1 : 0) +
    (/[A-Z]/.test(password) ? 1 : 0) +
    (/[0-9]/.test(password) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(password) ? 1 : 0),
    4,
  );

  const strengthColors = [
    "bg-slate-200",
    "bg-red-400",
    "bg-orange-400",
    "bg-amber-400",
    "bg-green-500",
  ];

  async function handleSubmit(formData: FormData) {
    if (formData.get("password") !== formData.get("confirmPassword")) {
      setStatus("error");
      setMessage("Passwords do not match.");
      return;
    }

    setStatus("loading");
    try {
      const result = await updatePassword(formData);
      if (result && !result.success) {
        setStatus("error");
        setMessage(result.message);
      }
      // Success case redirects automatically via the server action
    } catch (err) {
      setStatus("error");
      setMessage("An unexpected error occurred.");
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
          <h1 className="text-2xl font-bold text-slate-900 mt-4">
            Set New Password
          </h1>
          <p className="text-sm text-slate-500">
            Please enter a strong password to secure your account.
          </p>
        </div>

        {/* Form State */}
        <form action={handleSubmit} className="space-y-5">
          {status === "error" && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg animate-in slide-in-from-top-2">
              {message}
            </div>
          )}

          <div className="space-y-2 relative">
            <Label htmlFor="password" className="text-slate-700">
              New Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={status === "loading"}
                className="h-11 border-slate-200 focus:border-indigo-500 pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Password Strength Indicator */}
            {password.length > 0 && (
              <div className="flex gap-1 mt-2">
                {[1, 2, 3, 4].map((index) => (
                  <div
                    key={index}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${index <= strength ? strengthColors[strength] : "bg-slate-200"}`}
                  />
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500 mt-1">
              Must be at least 8 characters. We recommend a mix of letters,
              numbers, and symbols.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-slate-700">
              Confirm Password
            </Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              disabled={status === "loading"}
              className="h-11 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500"
            />
          </div>

          <Button
            type="submit"
            disabled={status === "loading" || password.length < 8}
            className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98] mt-6"
          >
            {status === "loading" ? (
              <div className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-white animate-spin" />
                Updating...
              </div>
            ) : (
              "Save new password"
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
