"use client";

import { useState, useTransition, Suspense } from "react";
import { login } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HardHat, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const searchParams = useSearchParams();
  const errorMsg = searchParams.get("error");
  const successMsg = searchParams.get("message");

  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="w-full max-w-sm space-y-8">
      {/* Mobile Logo (hidden on desktop) */}
      <div className="lg:hidden text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100">
          <HardHat className="h-6 w-6 text-indigo-600" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">BRIANS ENGINEERING</h1>
        <p className="text-sm text-slate-500">CENTRAL HUB</p>
      </div>

      {/* Welcome Text */}
      <div className="text-center lg:text-left">
        <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
        <p className="text-slate-500 mt-1">
          Sign in to your account to continue
        </p>
      </div>

      {/* Login Form */}
      <form
        action={(formData) => {
          startTransition(() => {
            login(formData);
          });
        }}
        className="space-y-5"
      >
        {/* Error Banner */}
        {errorMsg && (
          <div className="flex items-start gap-3 p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg animate-in slide-in-from-top-2">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p>{errorMsg}</p>
          </div>
        )}

        {/* Success Banner */}
        {successMsg && (
          <div className="flex items-start gap-3 p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg animate-in slide-in-from-top-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
            <p>{successMsg}</p>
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
            placeholder="you@company.com"
            required
            disabled={isPending}
            className="h-11 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-slate-700">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs text-indigo-600 hover:text-indigo-500"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              disabled={isPending}
              className="h-11 border-slate-200 focus:border-indigo-500 focus:ring-indigo-500 pr-10"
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
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40"
        >
          {isPending ? (
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-white animate-spin" />
              Signing in...
            </div>
          ) : (
            "Sign In"
          )}
        </Button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* LEFT SIDE: Hero Image with Overlay */}
      <div
        className="hidden lg:flex w-1/2 relative bg-cover bg-center"
        style={{ backgroundImage: "url('/login-hero.png')" }}
      >
        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/80 via-slate-900/70 to-indigo-900/60" />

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
              <h1 className="text-4xl font-bold text-white tracking-tight">
                BRIANS ENGINEERING
              </h1>
              <h2 className="text-3xl font-light text-indigo-300 tracking-wide">
                CENTRAL HUB
              </h2>
            </div>
            <p className="text-slate-300 text-sm max-w-md">
              Secure Operations Portal for Pipe Layering Contract Management
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mt-4">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
              System Online
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <Suspense
          fallback={
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-indigo-600 animate-spin" />
              Loading...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
