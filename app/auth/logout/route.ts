// app/auth/logout/route.ts
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  // Only same-origin forms may log a user out (no cross-site logout CSRF).
  const origin = request.headers.get('origin')
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').split(',')[0].trim()
  if (origin) {
    let originHost = ''
    try { originHost = new URL(origin).host } catch {}
    if (!host || originHost !== host) return new Response('Forbidden', { status: 403 })
  }

  const supabase = await createClient()
  await supabase.auth.signOut()
  // Relative Location: never built from the (spoofable) Host header.
  return new Response(null, { status: 303, headers: { Location: '/' } })
}
