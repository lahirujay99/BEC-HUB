'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { headers } from 'next/headers'
import { rateLimit } from '@/lib/rate-limit'

export async function login(formData: FormData) {
  const supabase = await createClient()

  // 1. Get data
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  // Rate Limiting check
  const headersList = await headers()
  const ip = headersList.get('x-forwarded-for') || '127.0.0.1'
  const rl = rateLimit(ip, 5, 15 * 60 * 1000) // 5 attempts per 15 minutes
  if (!rl.success) {
      return redirect(`/login?error=${encodeURIComponent('Too many attempts. Try again in 15 minutes.')}`)
  }

  // 2. Auth with Supabase
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  // 3. Handle failure
  if (error) {
    // We pass the email in changes to identify the failed attempt even without a logged-in user
    // In a real production app, we would look up the profile ID from the email via an admin client
    // For this implementation, we just pass the email in the changes.
    await import('@/lib/audit').then(m => m.logAuditAction({
      action: 'LOGIN_FAILURE',
      entityType: 'auth',
      changes: { email, reason: error.message }
    }));
    return redirect(`/login?error=${encodeURIComponent('Invalid credentials or account locked. Please try again.')}`)
  }

  // 4. Handle Success
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await import('@/lib/audit').then(m => m.logAuditAction({
      action: 'LOGIN_SUCCESS',
      entityType: 'auth',
      entityId: user.id
    }));
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}