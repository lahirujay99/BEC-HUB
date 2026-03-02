"use server";

import { createClient } from "@/utils/supabase/server";
import { logAuditAction } from "@/lib/audit";

export async function requestPasswordReset(formData: FormData) {
  const email = formData.get("email") as string;
  // Ensure an email is provided
  if (!email) {
    return { success: false, message: "Email is required." };
  }

  // We intentionally do NOT call supabase.auth.resetPasswordForEmail here anymore.
  // That must happen client-side strictly to correctly set the PKCE code_verifier cookie
  // in the user's browser. This action now solely exists for secure server-side Audit Logging.

  // Log the request
  await logAuditAction({
    action: "PASSWORD_RESET_REQUEST",
    entityType: "auth",
    changes: { email },
  });

  // ALWAYS return success to prevent hackers from knowing if an email exists in your system (Security Best Practice)
  return {
    success: true,
    message: "If this email is registered, an 8-digit code has been sent.",
  };
}
