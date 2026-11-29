'use client'
// components/dashboard/useCvAi.ts
// Runs one "write CV text with AI" request and reports the result with toasts.
import { useCallback, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { generateCvText, getCandidateContext } from '@/lib/cv/cvAi'

type Context = Awaited<ReturnType<typeof getCandidateContext>>
type Result = { summary: string; bullets: string[] }

export function useSupabase() {
  return useMemo(() => createClient(), [])
}

export function useCvAi(userId: string) {
  const supabase = useSupabase()
  const [busy, setBusy] = useState<string | null>(null)

  const run = useCallback(
    async (kind: string, build: (context: Context) => object | Promise<object>, apply: (result: Result, request: object) => void, variant: object | null = null) => {
      if (busy) return
      setBusy(kind)
      try {
        const context = await getCandidateContext(supabase, userId, variant)
        const request = await build(context)
        const result = await generateCvText(request)
        apply(result, request)
        toast.success('CV text written. Review it, then save.')
      } catch (error: any) {
        toast.error(error?.message || 'AI request failed')
      } finally {
        setBusy(null)
      }
    },
    [busy, supabase, userId]
  )

  return { busy, run, supabase }
}

/** Project description from a GitHub README. */
export async function generateDescription(githubUrl: string, language: 'id' | 'en' = 'id') {
  const res = await fetch('/api/ai/description', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ github_url: githubUrl.trim(), language }),
  }).catch(() => {
    throw new Error('Cannot reach the AI server')
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.description) throw new Error(data.error || `Request failed (${res.status})`)
  return data.description as string
}
