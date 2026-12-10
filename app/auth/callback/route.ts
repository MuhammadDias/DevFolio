// app/auth/callback/route.ts
import { createClient } from '@/lib/supabase/server'
import { safeRedirectPath } from '@/lib/safeUrl'
import { relativeRedirect } from '@/lib/relativeRedirect'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  // Only same-site paths: "?next=@evil.com" or "//evil.com" must not become an open redirect.
  const next = safeRedirectPath(searchParams.get('next'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Relative redirect: stays on the public domain even behind a tunnel (see lib/relativeRedirect).
      return relativeRedirect(next)
    }
  }

  return relativeRedirect('/auth/login?error=oauth_failed')
}
