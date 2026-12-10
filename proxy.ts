// proxy.ts (Next.js 16 middleware)
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { publicRedirect } from '@/lib/relativeRedirect'

const PROTECTED_ROUTES = ['/dashboard']
const AUTH_ROUTES     = ['/auth/login', '/auth/register']

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        sameSite: 'lax',
        path: '/',
        secure: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https',
      },
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // Redirect unauthenticated users away from protected routes
  const isProtected = PROTECTED_ROUTES.some(r => pathname.startsWith(r))
  if (isProtected && !user) {
    const params = new URLSearchParams({ redirectTo: pathname })
    return publicRedirect(request, `/auth/login?${params}`, { cookiesFrom: supabaseResponse })
  }

  // Redirect authenticated users away from auth pages
  const isAuthPage = AUTH_ROUTES.some(r => pathname.startsWith(r))
  if (isAuthPage && user) {
    return publicRedirect(request, '/dashboard', { cookiesFrom: supabaseResponse })
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
