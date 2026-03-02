"use server";

import { createClient } from "@/utils/supabase/server";

export async function verifyInviteCode(email: string, token: string) {
    if (!email || !token) {
        return { success: false, message: "Email and invitation code are required." };
    }

    const supabase = await createClient();

    // Verify the INVITE code specifically
    const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "invite", // <--- Key Difference from password reset: type is 'invite'
    });

    if (error) {
        return { success: false, message: error.message };
    }

    // If successful, Supabase automatically sets the session cookies
    // which will allow the user to access /set-password
    return { success: true };
}
