// lib/cv/cvAi.js
// Client-side helpers for the "write CV text with AI" features.
// The AI call itself runs in app/api/ai/cv-text (the API key never reaches the browser).
import { parseTags, plainText } from './projectUtils'
import { hashString } from './cvHash'
import { selectItems } from './cvModel'
import { toCvExperience, toCvProject } from './cvData'

/** Bullets are stored as a JSON array; older rows may hold a string. */
export const toBulletList = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean)
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) return toBulletList(parsed)
    } catch (error) {
      return value.split('\n').map((line) => line.trim()).filter(Boolean)
    }
  }
  return []
}

/** Textarea (one bullet per line) -> array for the cv_bullets column. */
export const linesToBullets = (text) =>
  String(text || '')
    .split('\n')
    .map((line) => line.replace(/^\s*[-*•]\s+/, '').trim())
    .filter(Boolean)

/**
 * The "candidate" block of every request, built from the CV profile (or a CV
 * variant, which overrides headline / target role / summary) and the skills
 * shown in the CV.
 */
/** @param {any} supabase @param {string} userId @param {any} [variant] */
export async function getCandidateContext(supabase, userId, variant = null) {
  const [cvResult, skillsResult] = await Promise.all([
    supabase.from('cv_profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('skills').select('name, show_in_cv').eq('user_id', userId).order('order_index', { ascending: true }),
  ])
  const cv = cvResult.error ? null : cvResult.data
  const skills = (skillsResult.data || []).filter((skill) => skill.show_in_cv !== false).map((skill) => skill.name)
  return {
    cv_language: cv?.cv_language === 'id' ? 'id' : 'en',
    candidate: {
      headline: variant?.headline || cv?.headline || '',
      target_role: variant?.target_role || cv?.target_role || '',
      summary: variant?.summary || cv?.summary || '',
      location: cv?.location || '',
      skills,
    },
  }
}

/** project: a CV-shaped project (see toCvProject). */
export const projectRequest = (project, context) => ({
  type: 'project',
  ...context,
  item: {
    title: project.cv_title || project.title || '',
    role: project.role || '',
    tags: parseTags(project.tags),
    description: plainText(project.description).slice(0, 4000),
    role_notes: project.role_notes || '',
  },
})

/** experience: a CV-shaped experience (see toCvExperience). */
export const experienceRequest = (experience, context) => ({
  type: 'experience',
  ...context,
  item: {
    title: experience.title || '',
    organization: experience.company || '',
    start_date: experience.start_date || null,
    end_date: experience.current ? null : experience.end_date || null,
    current: Boolean(experience.current),
    description: plainText(experience.description).slice(0, 4000),
  },
})

/** profile_summary: the candidate's own summary is passed as candidate.summary. */
export async function profileSummaryRequest(supabase, userId, context, overrides = {}) {
  const [profile, experiences, education] = await Promise.all([
    supabase.from('profiles').select('bio').eq('id', userId).maybeSingle(),
    supabase.from('experiences').select('position, company, show_in_cv, start_date').eq('user_id', userId).order('start_date', { ascending: false }),
    supabase.from('education').select('degree, field, institution, show_in_cv').eq('user_id', userId),
  ])
  const visible = (rows) => (rows || []).filter((row) => row.show_in_cv !== false)

  return {
    type: 'profile_summary',
    cv_language: overrides.cv_language || context.cv_language,
    candidate: { ...context.candidate, ...overrides.candidate },
    item: {
      bio: plainText(profile.data?.bio || ''),
      recent_titles: visible(experiences.data)
        .slice(0, 4)
        .map((row) => [row.position, row.company].filter(Boolean).join(' at ')),
      education: visible(education.data)
        .slice(0, 3)
        .map((row) => [[row.degree, row.field].filter(Boolean).join(' '), row.institution].filter(Boolean).join(', ')),
    },
  }
}

export async function generateCvText(request) {
  const res = await fetch('/api/ai/cv-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  }).catch(() => {
    throw new Error('Cannot reach the AI server')
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return { summary: data.summary || '', bullets: Array.isArray(data.bullets) ? data.bullets : [] }
}

/** Identifies the exact input of an AI request (cache key). */
export const requestHash = (request) => hashString(JSON.stringify(request))

/** What goes into the cv_ai column next to the AI text. */
export const aiRecord = (request, result) => ({
  input_hash: requestHash(request),
  summary: result.summary || '',
  bullets: result.bullets || [],
  generated_at: new Date().toISOString(),
})

const sameList = (a, b) => a.length === b.length && a.every((item, index) => item.trim() === String(b[index] || '').trim())

/**
 * State of an item's CV text:
 * - 'empty'  : no CV text yet
 * - 'ai'     : exactly what the AI last wrote
 * - 'edited' : changed by hand after the AI wrote it (never overwritten in bulk)
 * - 'legacy' : CV text from before the AI cache existed (origin unknown)
 */
export const cvTextState = (row) => {
  const bullets = toBulletList(row.cv_bullets)
  if (!bullets.length) return 'empty'
  const ai = row.cv_ai
  if (!ai || !Array.isArray(ai.bullets)) return 'legacy'
  const summaryChanged = 'cv_summary' in row && (row.cv_summary || '').trim() !== (ai.summary || '').trim()
  return sameList(bullets, ai.bullets) && !summaryChanged ? 'ai' : 'edited'
}

/**
 * Writes CV text for the projects / experiences of a variant (or everything
 * marked "show in CV"), one AI call per item.
 * - Items edited by hand are never overwritten.
 * - Items whose input did not change since the last AI run are skipped (cache),
 *   unless force = true.
 * - CV text from before the cache existed is only rewritten with force = true.
 */
/** @param {{ supabase: any, userId: string, variant?: any, force?: boolean, onProgress?: (progress: { done: number, total: number, current: string | null }) => void }} options */
export async function generateAllCvText({ supabase, userId, variant = null, force = false, onProgress = () => {} }) {
  const context = await getCandidateContext(supabase, userId, variant)
  const [projects, experiences] = await Promise.all([
    supabase.from('portfolio_items').select('*').eq('user_id', userId),
    supabase.from('experiences').select('*').eq('user_id', userId),
  ])
  if (projects.error) throw projects.error
  if (experiences.error) throw experiences.error

  const selected = selectItems({
    projects: (projects.data || []).map(toCvProject),
    experiences: (experiences.data || []).map(toCvExperience),
    variant,
  })
  const skipped = { edited: [], unchanged: 0, legacy: 0 }

  const jobs = [
    ...selected.projects.map((row) => ({ table: 'portfolio_items', row, label: row.cv_title || row.title, request: projectRequest(row, context) })),
    ...selected.experiences.map((row) => ({ table: 'experiences', row, label: row.title, request: experienceRequest(row, context) })),
  ].filter((job) => {
    const state = cvTextState(job.row)
    if (state === 'edited') {
      skipped.edited.push(job.label)
      return false
    }
    if (state === 'legacy' && !force) {
      skipped.legacy += 1
      return false
    }
    if (state === 'ai' && !force && job.row.cv_ai?.input_hash === requestHash(job.request)) {
      skipped.unchanged += 1
      return false
    }
    return true
  })

  const failed = []
  for (let index = 0; index < jobs.length; index += 1) {
    const job = jobs[index]
    onProgress({ done: index, total: jobs.length, current: job.label })
    try {
      const result = await generateCvText(job.request)
      const record = aiRecord(job.request, result)
      const patch =
        job.table === 'portfolio_items'
          ? { cv_summary: result.summary || null, cv_bullets: result.bullets, cv_ai: record }
          : { cv_bullets: result.bullets, cv_ai: record }
      const { error } = await supabase.from(job.table).update(patch).eq('id', job.row.id).eq('user_id', userId)
      if (error) throw error
    } catch (error) {
      failed.push({ label: job.label, message: error.message })
      // Stop early when every next item would fail the same way (rate limit, auth,
      // server config, or a database that has not been migrated yet).
      if (/too many|quota|login|expired|not allowed|configured|reach the ai server|schema cache|does not exist|permission denied/i.test(error.message)) break
    }
  }
  onProgress({ done: jobs.length, total: jobs.length, current: null })
  return { total: jobs.length, failed, skipped }
}
