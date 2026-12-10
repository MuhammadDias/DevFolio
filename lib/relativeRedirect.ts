// lib/relativeRedirect.ts
// Redirect with a *relative* Location header ("/dashboard").
// Behind a tunnel or reverse proxy, Next.js may see the internal host
// (localhost:3000) in request.url; an absolute redirect built from it sends
// the browser to https://localhost:3000/... A relative Location is resolved by
// the browser against the address it is actually on.
import { NextResponse } from 'next/server'

export function relativeRedirect(path: string, { status = 307, cookiesFrom }: { status?: number; cookiesFrom?: NextResponse } = {}) {
  const location = path.startsWith('/') && !path.startsWith('//') ? path : '/'
  const response = new NextResponse(null, { status, headers: { Location: location } })
  // Keep refreshed auth cookies (set on another response object) on the redirect.
  cookiesFrom?.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
  return response
}

/**
 * Origin the browser used ("https://abc.trycloudflare.com"), from the Host /
 * X-Forwarded-* headers the tunnel or proxy passes on. request.nextUrl can show
 * the internal address (http://localhost:3000) behind a tunnel.
 */
export function publicOrigin(request: Request & { nextUrl?: URL }) {
  const h = request.headers
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim()
  const internal = request.nextUrl ?? new URL(request.url)
  const validHost = /^[a-z0-9.-]+(:\d{1,5})?$/i.test(host) ? host : internal.host
  const forwardedProto = (h.get('x-forwarded-proto') || '').split(',')[0].trim()
  const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : internal.protocol.replace(':', '')
  return `${proto}://${validHost}`
}

/** Absolute redirect on the public origin. Needed in middleware, which rejects relative Locations. */
export function publicRedirect(request: Request & { nextUrl?: URL }, path: string, { status = 307, cookiesFrom }: { status?: number; cookiesFrom?: NextResponse } = {}) {
  const location = path.startsWith('/') && !path.startsWith('//') ? path : '/'
  const response = NextResponse.redirect(new URL(location, publicOrigin(request)), status)
  cookiesFrom?.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
  return response
}
