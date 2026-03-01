"use server";

import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { logAuditAction } from "@/lib/audit";

export async function updatePassword(formData: FormData) {
  const newPassword = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (newPassword !== confirmPassword) {
    return { success: false, message: "Passwords do not match." };
  }

  if (newPassword.length < 8) {
    return {
      success: false,
      message: "Password must be at least 8 characters long.",
    };
  }

  const supabase = await createClient();

  // The user already has a secure temporary session from the edge callback verification
  const { error, data } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  // Log the successful password change
  await logAuditAction({
    action: "PASSWORD_CHANGED",
    entityType: "auth",
    entityId: data.user?.id,
  });

  redirect(
    "/login?message=Password updated successfully. You can now sign in.",
  );
}
