"use server";

import { createClient } from "@/utils/supabase/server";

export async function verifyResetCode(email: string, token: string) {
    if (!email || !token) {
        return { success: false, message: "Email and code are required." };
    }

    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "recovery",
    });

    if (error) {
        return { success: false, message: error.message };
    }

    // If successful, Supabase automatically sets the session cookies
    // which will allow the user to access /reset-password
    return { success: true };
}

export async function resendResetCode(email: string) {
    if (!email) {
        return { success: false, message: "Email is required." };
    }

    const supabase = await createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
        return { success: false, message: error.message };
    }

    return { success: true };
}
