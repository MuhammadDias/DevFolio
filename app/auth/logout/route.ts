// app/auth/logout/route.ts
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/lib/siteUrl'
import { NextResponse } from 'next/server'

export async function POST() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  return NextResponse.redirect(new URL('/', (await getSiteUrl()) || 'http://localhost:3000'), 303)
}
