// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Session cookies: never sent cross-site, and only over HTTPS when the site uses HTTPS.
      cookieOptions: {
        sameSite: 'lax',
        path: '/',
        secure: typeof window !== 'undefined' && window.location.protocol === 'https:',
      },
    }
  )
}
