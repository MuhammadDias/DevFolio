// lib/ai/cvText.ts — server only.
// Turns one project / experience / profile into ATS-ready CV text,
// following the CV writing guide (used as the system prompt).
import { CV_WRITING_GUIDE } from './cvWritingGuide'
import { chatCompletion, HttpError, type ChatMessage } from './server'

const TYPES = ['project', 'experience', 'profile_summary'] as const
type CvTextType = (typeof TYPES)[number]
const MAX_BULLETS = 4

/* ---------------- Input: keep only known fields, with length caps ---------------- */

const str = (value: unknown, max = 300) => (typeof value === 'string' ? value.replace(/\u0000/g, '').trim().slice(0, max) : '')
const strList = (value: unknown, maxItems = 30, maxLen = 80) =>
  (Array.isArray(value) ? value : [])
    .map((item) => str(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems)
const date = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null)

export function sanitizeRequest(body: any) {
  const type = body?.type as CvTextType
  if (!TYPES.includes(type)) throw new HttpError(400, 'Unknown type')
  const raw = body.item || {}

  const candidate = {
    headline: str(body.candidate?.headline),
    target_role: str(body.candidate?.target_role),
    summary: str(body.candidate?.summary, 1500),
    location: str(body.candidate?.location),
    skills: strList(body.candidate?.skills),
  }

  let item: Record<string, unknown>
  if (type === 'project') {
    item = { title: str(raw.title), role: str(raw.role, 120), tags: strList(raw.tags, 20, 50), description: str(raw.description, 4000), role_notes: str(raw.role_notes, 1500) }
    if (!item.title && !item.description) throw new HttpError(400, 'Project needs a title or description')
  } else if (type === 'experience') {
    item = {
      title: str(raw.title),
      organization: str(raw.organization),
      start_date: date(raw.start_date),
      end_date: date(raw.end_date),
      current: Boolean(raw.current),
      description: str(raw.description, 4000),
    }
    if (!item.title && !item.description) throw new HttpError(400, 'Experience needs a title or description')
  } else {
    item = { bio: str(raw.bio, 2000), recent_titles: strList(raw.recent_titles, 8, 150), education: strList(raw.education, 5, 150) }
  }

  return { type, cv_language: body.cv_language === 'id' ? 'id' : 'en', candidate, item }
}

/* ---------------- Output: parse and normalise the model's JSON ---------------- */

const cleanLine = (value: unknown) =>
  String(value || '')
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/^\s*([-*•]|\d+[.)])\s+/, '')
    .trim()

export function parseReply(text: string, type: CvTextType) {
  const unfenced = String(text || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
  const start = unfenced.indexOf('{')
  const end = unfenced.lastIndexOf('}')
  if (start === -1 || end <= start) return null

  let data: any
  try {
    data = JSON.parse(unfenced.slice(start, end + 1))
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null

  let summary = type === 'experience' ? '' : cleanLine(data.summary)
  if (type === 'project') summary = summary.replace(/\.$/, '')
  const bullets =
    type === 'profile_summary'
      ? []
      : (Array.isArray(data.bullets) ? data.bullets : [])
          .map(cleanLine)
          .map((line: string) => line.replace(/\.$/, ''))
          .filter(Boolean)
          .slice(0, MAX_BULLETS)

  if (type === 'profile_summary' ? !summary : bullets.length === 0) return null
  return { summary, bullets: bullets as string[] }
}

// Optional: a stronger model just for CV writing (AI_CV_MODEL).
const cvModel = () => (process.env.AI_CV_MODEL || '').trim() || undefined

export async function generateCvText(request: ReturnType<typeof sanitizeRequest>) {
  const messages: ChatMessage[] = [
    { role: 'system', content: CV_WRITING_GUIDE },
    { role: 'user', content: JSON.stringify(request) },
  ]

  const first = await chatCompletion(messages, { temperature: 0.3, maxTokens: 600, model: cvModel() })
  const parsed = parseReply(first, request.type)
  if (parsed) return parsed

  // One retry: remind the model of the exact output contract.
  const second = await chatCompletion(
    [
      ...messages,
      { role: 'assistant', content: first.slice(0, 2000) },
      { role: 'user', content: 'That reply was not valid. Reply again with ONLY one JSON object: {"summary": "string", "bullets": ["string"]}' },
    ],
    { temperature: 0.1, maxTokens: 600, model: cvModel() }
  )
  const retried = parseReply(second, request.type)
  if (retried) return retried
  throw new HttpError(502, 'AI returned an invalid answer, please try again')
}
