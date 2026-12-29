import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { logSupabaseConnectionOnce } from '@/lib/supabase-connection-log'
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from '@/lib/supabase-config'

function isPersonalFinancePath(pathname: string): boolean {
  return (
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/transactions') ||
    pathname.startsWith('/dashboard/budgets') ||
    pathname.startsWith('/dashboard/accounts')
  )
}

function applyWorkspaceRedirect(request: NextRequest, response: NextResponse): NextResponse {
  const pathname = request.nextUrl.pathname
  if (!isPersonalFinancePath(pathname)) return response

  const url = request.nextUrl.clone()
  url.pathname = '/dashboard/business'
  url.search = ''
  const redirect = NextResponse.redirect(url, 307)
  response.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie.name, cookie.value)
  })
  return redirect
}

export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    const pathname = request.nextUrl.pathname
    const isPublic =
      pathname.startsWith('/login') ||
      pathname.startsWith('/signup') ||
      pathname.startsWith('/auth')
    if (!isPublic) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('error', 'config')
      return NextResponse.redirect(url)
    }
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({
    request,
  })
  // Read before Supabase clears it: tells an ended session from a first visit.
  const hadSession = request.cookies.getAll().some((c) => /^sb-.*-auth-token/.test(c.name))

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    getSupabaseUrl()!,
    getSupabaseAnonKey()!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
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

  // Do not run code between createServerClient and supabase.auth.getClaims().
  // A simple mistake could make it very hard to debug issues with users being
  // randomly logged out.

  // Checks the signature here instead of asking Supabase on every screen change.
  // An expired session is still renewed or rejected by Supabase, and the database
  // checks every read and write on its own.
  const { data, error: authError } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims.sub)

  logSupabaseConnectionOnce(!authError, authError?.message)

  const pathname = request.nextUrl.pathname
  const isPublic =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/auth")

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    if (hadSession) url.searchParams.set("closed", "1")
    return NextResponse.redirect(url)
  }

  if (
    signedIn &&
    (pathname.startsWith("/login") || pathname.startsWith("/signup"))
  ) {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard/business"
    url.search = ""
    const redirect = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie.name, cookie.value)
    })
    return redirect
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return applyWorkspaceRedirect(request, supabaseResponse)
}
