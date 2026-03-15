import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // This refreshes the Auth token and gets the current user
  const { data: { user } } = await supabase.auth.getUser()

  // Protect dashboard routes
  if (!user && request.nextUrl.pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Redirect logged-in users away from auth pages (like login/forgot password)
  const isAuthPage = request.nextUrl.pathname === '/login' ||
    request.nextUrl.pathname === '/forgot-password' ||
    request.nextUrl.pathname === '/verify-code' ||
    request.nextUrl.pathname === '/join'

  // These pages specifically REQUIRE a session to update the password securely.
  // We must not redirect them to the dashboard if they have a session.
  const isPasswordSetPage = request.nextUrl.pathname === '/reset-password' ||
    request.nextUrl.pathname === '/set-password'

  if (user && isAuthPage) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Also still redirect away from base route if logged in
  if (user && request.nextUrl.pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Allow unauthenticated access to auth API routes and confirmation routes
  if (
    request.nextUrl.pathname.startsWith('/api/auth/') ||
    request.nextUrl.pathname.startsWith('/auth/confirm')
  ) {
    return supabaseResponse
  }

  // Role-based Route Guards
  if (user && request.nextUrl.pathname.startsWith('/dashboard')) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    const role = profile?.role

    // Settings page restricted to Editor and Executive
    if (request.nextUrl.pathname.startsWith('/dashboard/settings')) {
      if (role !== 'super_admin' && role !== 'editor' && role !== 'executive') {
        const url = request.nextUrl.clone()
        url.pathname = '/dashboard' // redirect to home dashboard
        url.searchParams.set('error', 'unauthorized')
        return NextResponse.redirect(url)
      }
    }

    // HR page restricted to Editor and Executive
    if (request.nextUrl.pathname.startsWith('/dashboard/hr')) {
      if (role !== 'super_admin' && role !== 'editor' && role !== 'executive') {
        const url = request.nextUrl.clone()
        url.pathname = '/dashboard'
        url.searchParams.set('error', 'unauthorized')
        return NextResponse.redirect(url)
      }
    }
  }

  return supabaseResponse
}