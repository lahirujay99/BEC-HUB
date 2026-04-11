import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as any;

  // The 'next' param is used to determine where to send the user after successful verification.
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/dashboard';

  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  if (code) {
    const supabase = await createClient();

    // Exchange the code for a secure auth session. This validates the link.
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // If successful, the user now has a temporary session and we redirect them to the reset-password page
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // If the link is expired, missing a code, or invalid, redirect to login with an error
  return NextResponse.redirect(
    `${origin}/login?error=Invalid or expired reset link. Please try again.`,
  );
}
