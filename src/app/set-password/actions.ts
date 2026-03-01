"use server";

import { createClient } from "@/utils/supabase/server";

export async function setInitialPassword(formData: FormData) {
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (!password || password.length < 6) {
        return { success: false, error: "Password must be at least 6 characters." };
    }

    if (password !== confirmPassword) {
        return { success: false, error: "Passwords do not match." };
    }

    const supabase = await createClient();

    // The user should already have an active session thanks to the /auth/confirm token_hash verification
    const { error } = await supabase.auth.updateUser({
        password: password,
    });

    if (error) {
        console.error("Set password error:", error.message);
        return { success: false, error: error.message };
    }

    return { success: true };
}
