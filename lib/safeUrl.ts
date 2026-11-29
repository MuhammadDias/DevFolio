// lib/safeUrl.ts
// User-supplied links are rendered as href/src on public pages. Only http(s)
// may ever reach the DOM: "javascript:", "data:", "vbscript:" etc. would run
// script in the visitor's browser (stored XSS).

const SCHEME = /^[a-z][a-z0-9+.-]*:/i
// "example.com", "example.com/path", "sub.example.co.id/x?y"
const BARE_DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i

/** Absolute http(s) URL, or null when empty / unsafe / not a web link. Bare domains get https://. */
export function safeHref(value: string | null | undefined): string | null {
  const raw = String(value ?? '').trim()
  if (!raw) return null
  // Strip whitespace/control characters browsers ignore inside a scheme ("java\tscript:").
  const compact = raw.replace(/[\u0000- \u007f-\u009f]+/g, '')
  let candidate = compact
  if (!SCHEME.test(compact)) {
    if (compact.startsWith('//') || !BARE_DOMAIN.test(compact)) return null
    candidate = `https://${compact}`
  }
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

/** Image source: http(s) only (no data:/blob: from stored data). */
export const safeImageSrc = (value: string | null | undefined) => safeHref(value)

/** Profile link for a social network: accepts "user", "@user" or a full URL on that host. */
export function socialHref(value: string | null | undefined, base: 'https://github.com/' | 'https://linkedin.com/in/' | 'https://x.com/'): string | null {
  const raw = String(value ?? '').trim()
  if (!raw) return null
  const host = new URL(base).hostname.replace(/^www\./, '')
  if (raw.includes('/') || raw.includes('.')) {
    const href = safeHref(raw)
    if (!href) return null
    const linkHost = new URL(href).hostname.replace(/^www\./, '')
    // Only accept links that point to the expected network (or its subdomains).
    return linkHost === host || linkHost.endsWith(`.${host}`) || (host === 'x.com' && /(^|\.)twitter\.com$/.test(linkHost)) ? href : null
  }
  const handle = raw.replace(/^@/, '')
  return /^[A-Za-z0-9_-]{1,100}$/.test(handle) ? `${base}${encodeURIComponent(handle)}` : null
}

/** For forms: true when the field is empty or a safe web link. */
export const isSafeUrlInput = (value: string | null | undefined) => !String(value ?? '').trim() || safeHref(value) !== null

/**
 * Validates URL fields before saving. Returns an error message for the first
 * invalid field, or null when all are fine.
 */
export function firstUnsafeUrl(fields: Record<string, string | null | undefined>): string | null {
  for (const [label, value] of Object.entries(fields)) {
    if (!isSafeUrlInput(value)) return `${label} must be a web link (https://…).`
  }
  return null
}

/**
 * Same-site path for redirects after login/OAuth. Anything that is not a plain
 * relative path ("//evil.com", "/\\evil.com", "https://evil.com", "@evil.com")
 * falls back to the default, preventing open redirects.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = '/dashboard'): string {
  const raw = String(value ?? '')
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f\u007f\\]/.test(raw)) return fallback
  try {
    const url = new URL(raw, 'http://local.invalid')
    if (url.origin !== 'http://local.invalid') return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
