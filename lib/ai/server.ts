// lib/ai/server.ts — server only.
// OpenAI-compatible chat completion (OpenRouter by default) + GitHub README reader.
import { createClient } from '@/lib/supabase/server'
import { clientIp, rateLimit } from '@/lib/rateLimit'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const REQUEST_TIMEOUT_MS = 30000

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const env = (name: string, fallback = '') => (process.env[name] || fallback).replace(/\u0000/g, '').trim()

const httpFetch = (url: string, options: RequestInit = {}) =>
  fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), cache: 'no-store' })

const MAX_BODY_BYTES = 32 * 1024

const intEnv = (name: string, fallback: number) => {
  const value = Number.parseInt(env(name), 10)
  return Number.isFinite(value) && value > 0 ? value : fallback
}

/**
 * Rejects cross-site requests (defence in depth on top of SameSite cookies):
 * when the browser sends an Origin header it must match the host serving the API.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').split(',')[0].trim().toLowerCase()
  let originHost = ''
  try {
    originHost = new URL(origin).host.toLowerCase()
  } catch {
    throw new HttpError(403, 'Cross-site request blocked')
  }
  if (!host || originHost !== host) throw new HttpError(403, 'Cross-site request blocked')
}

/** Parses a JSON body of at most MAX_BODY_BYTES. */
export async function readJsonBody(request: Request): Promise<any> {
  const declared = Number(request.headers.get('content-length') || 0)
  if (declared > MAX_BODY_BYTES) throw new HttpError(413, 'Request is too large')
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'Request is too large')
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, 'Invalid JSON')
  }
}

/**
 * Only signed-in users may spend AI credits, within a rate limit.
 * Optional allow-list: AI_ALLOWED_EMAILS=a@x.com,b@y.com
 * Limits (per user, per hour): AI_RATE_LIMIT_PER_HOUR (default 60); per IP: 3x that.
 */
export async function requireAiUser(request: Request) {
  assertSameOrigin(request)

  const ipLimit = rateLimit(`ai:ip:${clientIp(request)}`, intEnv('AI_RATE_LIMIT_PER_HOUR', 60) * 3, 60 * 60 * 1000)
  if (!ipLimit.ok) throw new HttpError(429, `Too many AI requests, try again in ${Math.ceil(ipLimit.retryAfter / 60)} min`)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new HttpError(401, 'Login required')

  const allowed = env('AI_ALLOWED_EMAILS')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
  if (allowed.length && !allowed.includes(String(user.email || '').toLowerCase())) {
    throw new HttpError(403, 'AI features are not enabled for this account')
  }

  const burst = rateLimit(`ai:user-min:${user.id}`, 10, 60 * 1000)
  const hourly = burst.ok ? rateLimit(`ai:user:${user.id}`, intEnv('AI_RATE_LIMIT_PER_HOUR', 60), 60 * 60 * 1000) : burst
  if (!hourly.ok) throw new HttpError(429, `Too many AI requests, try again in ${Math.max(1, Math.ceil(hourly.retryAfter / 60))} min`)
  return { user, supabase }
}

type SupabaseServer = Awaited<ReturnType<typeof createClient>>

/**
 * Runs one AI job against the user's monthly plan quota (see migration 005):
 * a credit is taken before the call and given back when the call fails.
 */
export async function withAiCredit<T>(supabase: SupabaseServer, kind: string, job: () => Promise<T>): Promise<T> {
  const { data, error } = await supabase.rpc('consume_ai_credit', { p_kind: kind })
  if (error) {
    if (error.hint === 'AI_QUOTA' || /AI quota/i.test(error.message)) throw new HttpError(402, error.message)
    if (/function .* does not exist|schema cache/i.test(error.message)) throw new HttpError(500, 'AI quota is not set up yet (run migration 005)')
    throw new HttpError(500, 'Could not check your AI quota')
  }
  try {
    return await job()
  } catch (jobError) {
    await supabase.rpc('refund_ai_credit', { p_usage_id: (data as { usage_id?: string } | null)?.usage_id }).then(
      () => undefined,
      () => undefined
    )
    throw jobError
  }
}

/* ------------------------------------------------------------------ */
/* GitHub                                                              */
/* ------------------------------------------------------------------ */

export function parseGithubRepo(input: unknown) {
  let parsed: URL
  try {
    parsed = new URL(String(input || '').trim())
  } catch {
    throw new HttpError(400, 'Invalid GitHub URL')
  }
  if (!['github.com', 'www.github.com'].includes(parsed.hostname)) throw new HttpError(400, 'Invalid GitHub URL')
  const [owner, rawRepo] = parsed.pathname.split('/').filter(Boolean)
  const repo = (rawRepo || '').replace(/\.git$/, '')
  const validPart = /^[A-Za-z0-9_.-]{1,100}$/
  if (!validPart.test(owner || '') || !validPart.test(repo)) throw new HttpError(400, 'Invalid GitHub URL')
  return { owner, repo }
}

export async function readRepository(owner: string, repo: string) {
  const headers: Record<string, string> = {
    'User-Agent': 'devfolio-server',
    ...(env('GITHUB_TOKEN') ? { Authorization: `Bearer ${env('GITHUB_TOKEN')}` } : {}),
  }
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`

  const readmeRes = await httpFetch(`${base}/readme`, { headers: { ...headers, Accept: 'application/vnd.github.v3.raw' } })
  if (readmeRes.ok) {
    const readme = (await readmeRes.text()).slice(0, 20000)
    if (readme && readme.trim().length >= 20) return readme
  }

  const repoRes = await httpFetch(base, { headers: { ...headers, Accept: 'application/vnd.github.v3+json' } })
  if (repoRes.status === 404) throw new HttpError(404, 'Repository not found (is it public?)')
  if (!repoRes.ok) throw new HttpError(502, 'Could not read the repository from GitHub')
  const data = await repoRes.json()
  return [
    `Repository: ${data.name}`,
    `Description: ${data.description || 'No description'}`,
    `Language: ${data.language || 'Unknown'}`,
    `Topics: ${(data.topics || []).join(', ') || 'None'}`,
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* Chat completion                                                     */
/* ------------------------------------------------------------------ */

/** Reads a chat completion reply: plain JSON, or an SSE stream ("data: {...}") some providers send even with stream=false. */
export function parseChatResponse(text: string) {
  const trimmed = String(text || '').trim()
  if (!trimmed.startsWith('data:')) {
    const data = JSON.parse(trimmed)
    return data?.choices?.[0]?.message?.content?.trim() || ''
  }
  let out = ''
  for (const line of trimmed.split('\n')) {
    if (!line.startsWith('data:')) continue
    const payload = line.slice(5).trim()
    if (!payload || payload === '[DONE]') continue
    try {
      const choice = JSON.parse(payload)?.choices?.[0]
      out += choice?.delta?.content ?? choice?.message?.content ?? ''
    } catch {
      /* skip non-JSON lines */
    }
  }
  return out.trim()
}

/**
 * Provider (OpenAI-compatible):
 * - AI_BASE_URL / AI_API_KEY / AI_MODEL -> any OpenAI-compatible server
 * - AI_BASE_URL empty                   -> OpenRouter (OPENROUTER_API_KEY / OPENROUTER_MODEL)
 */
function getAiConfig() {
  const baseUrl = env('AI_BASE_URL').replace(/\/+$/, '')
  if (baseUrl) {
    return { url: `${baseUrl}/chat/completions`, apiKey: env('AI_API_KEY'), model: env('AI_MODEL'), name: 'AI', openRouter: false }
  }
  return {
    url: OPENROUTER_URL,
    apiKey: env('OPENROUTER_API_KEY'),
    model: env('OPENROUTER_MODEL', 'openai/gpt-4o-mini'),
    name: 'OpenRouter',
    openRouter: true,
  }
}

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export async function chatCompletion(
  messages: ChatMessage[],
  { temperature = 0.4, maxTokens = 350, model }: { temperature?: number; maxTokens?: number; model?: string } = {}
) {
  const ai = getAiConfig()
  if (model) ai.model = model
  if (ai.openRouter && !ai.apiKey) throw new HttpError(500, 'OPENROUTER_API_KEY is not configured on the server')

  const body = JSON.stringify({ model: ai.model, stream: false, messages, temperature, max_tokens: maxTokens })
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(ai.apiKey ? { Authorization: `Bearer ${ai.apiKey}` } : {}),
    ...(ai.openRouter ? { 'X-Title': 'DevFolio' } : {}),
    ...(ai.openRouter && env('NEXT_PUBLIC_APP_URL') ? { 'HTTP-Referer': env('NEXT_PUBLIC_APP_URL') } : {}),
  }

  let res = await httpFetch(ai.url, { method: 'POST', headers, body })
  if (!res.ok && (res.status === 429 || res.status === 503)) {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    res = await httpFetch(ai.url, { method: 'POST', headers, body })
  }
  if (!res.ok) {
    console.error(`${ai.name} HTTP error:`, res.status, (await res.text()).slice(0, 500))
    throw new HttpError(502, res.status === 429 ? 'AI is busy, try again in a minute' : 'AI request failed')
  }

  const reply = parseChatResponse(await res.text())
  if (!reply) throw new HttpError(502, 'AI returned an empty response')
  return reply
}

/** Uniform JSON error for route handlers. */
export function errorResponse(error: unknown, fallback: string) {
  const status = error instanceof HttpError ? error.status : 500
  if (status >= 500) console.error(fallback, error)
  const message = error instanceof HttpError ? error.message : fallback
  return Response.json({ error: message }, { status })
}
