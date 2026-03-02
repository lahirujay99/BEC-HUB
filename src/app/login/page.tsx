"use client";

import { useState, useTransition, Suspense } from "react";
import AuthLayout from "@/components/layout/AuthLayout";
import { login } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
            <Button
              variant="ghost"
              className="h-8 px-2 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-medium"
              asChild
            >
              <Link href="/forgot-password">
                Forgot password?
              </Link>
            </Button>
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

        <div className="flex items-center space-x-2">
          <Checkbox id="remember" name="remember" className="border-slate-300 text-indigo-600 focus:ring-indigo-500" />
          <Label
            htmlFor="remember"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-slate-600 cursor-pointer"
          >
            Remember me
          </Label>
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

        <div className="relative pt-2">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-500">Or</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full h-11 border-indigo-200 text-indigo-700 hover:bg-slate-50 hover:text-indigo-800 font-medium"
          asChild
        >
          <Link href="/join">
            Join via Invitation
          </Link>
        </Button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout>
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
    </AuthLayout>
  );
}
