import { createClient } from '@supabase/supabase-js'

// This client uses the Service Role Key, bypassing Row Level Security.
// ONLY to be used in secure Server Actions.
export function createAdminClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        }
    )
}
