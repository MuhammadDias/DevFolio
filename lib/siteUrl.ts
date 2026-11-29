// lib/siteUrl.ts — server only.
// The public URL the site is being served from, taken from the request
// (works behind Nginx / Cloudflare Tunnel via X-Forwarded-* headers).
// NEXT_PUBLIC_APP_URL is only a fallback, so a stale value (e.g. an old
// Vercel domain) no longer leaks into links.
import { headers } from 'next/headers'

export async function getSiteUrl(): Promise<string> {
  const h = await headers()
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim()
  if (host) {
    const forwardedProto = (h.get('x-forwarded-proto') || '').split(',')[0].trim()
    const isLocal = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(host)
    const proto = forwardedProto || (isLocal ? 'http' : 'https')
    return `${proto}://${host}`
  }
  return (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/+$/, '')
}
