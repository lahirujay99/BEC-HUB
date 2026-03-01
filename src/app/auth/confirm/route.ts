import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url)
    const token_hash = searchParams.get('token_hash')
    const type = searchParams.get('type') as any
    const next = searchParams.get('next') ?? '/dashboard'

    if (token_hash && type) {
        const supabase = await createClient()

        // verifyOtp runs entirely Server-Side. Bot prefetch requests cannot consume 
        // the resulting session cookie because bots do not persist cookies like browsers do. 
        // This allows the real user to securely click the link afterward.
        const { error } = await supabase.auth.verifyOtp({ token_hash, type })

        if (!error) {
            return NextResponse.redirect(new URL(next, request.url))
        } else {
            console.error("verifyOtp Error:", error.message)
        }
    }

    // If verification fails or parameters are missing, redirect to login with error
    return NextResponse.redirect(
        new URL('/login?error=Invalid or expired reset link. Please try again.', request.url)
    )
}
