'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()

  // 1. Get data
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  // 2. Auth with Supabase
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  // 3. Handle failure
  if (error) {
    return redirect('/login?error=Invalid credentials')
  }

  // 4. Handle Success
  revalidatePath('/', 'layout')
  redirect('/dashboard')
}