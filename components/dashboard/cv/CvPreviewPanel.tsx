'use client'
// components/dashboard/cv/CvPreviewPanel.tsx
// Renders the real PDF (same renderer as the download) and lists what to fix.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from '@/lib/toast'
import { AlertTriangle, CircleAlert, Download, Info, Plus, RefreshCw } from 'lucide-react'
import type { CvVariant } from '@/lib/types'
import { getCvData } from '@/lib/cv/cvData'
import { buildCv, MAX_CV_EXPERIENCES, MAX_CV_PROJECTS, MAX_CV_TITLE_LENGTH } from '@/lib/cv/cvModel'
import { checkCv } from '@/lib/cv/cvChecks'
import { countPdfPages, renderCvBlob, saveBlob } from '@/lib/cv/downloadCv'
import { siteCategoryForGroup, skillGroupLabel } from '@/lib/cv/cvSkills'
import { useSupabase } from '../useCvAi'

type Warning = { level: 'error' | 'warn' | 'info'; message: string }
type Suggestion = { name: string; group: string }

const LEVEL_STYLE = {
  error: { icon: CircleAlert, className: 'text-red-700' },
  warn: { icon: AlertTriangle, className: 'text-amber-700' },
  info: { icon: Info, className: 'text-black/55' },
}

type State = { loading: boolean; url: string | null; blob: Blob | null; fileName: string; pages: number | null; warnings: Warning[]; suggestions: Suggestion[]; error: string | null }

export default function CvPreviewPanel({ userId, username, variants, refreshKey, branding = false }: { userId: string; username: string; variants: CvVariant[]; refreshKey: number; branding?: boolean }) {
  const supabase = useSupabase()
  const [slug, setSlug] = useState('')
  const [state, setState] = useState<State>({ loading: false, url: null, blob: null, fileName: 'CV.pdf', pages: null, warnings: [], suggestions: [], error: null })
  const urlRef = useRef<string | null>(null)

  const defaultSlug = useMemo(() => variants.find((variant) => variant.is_default)?.slug || '', [variants])
  const activeSlug = slug || defaultSlug

  const render = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const data = await getCvData(supabase, userId, { variantSlug: activeSlug || null, owner: true })
      const cv = { ...buildCv(data, { includePhone: true }), branding }
      const blob = await renderCvBlob(cv)
      const pages = await countPdfPages(blob)
      const { warnings, suggestions } = checkCv(cv, { skills: data.skills, pages })
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setState({ loading: false, url, blob, fileName: cv.fileName, pages, warnings: warnings as Warning[], suggestions: suggestions as Suggestion[], error: null })
    } catch (error: any) {
      console.error('CV preview failed:', error)
      setState((prev) => ({ ...prev, loading: false, error: error?.message || 'Preview failed' }))
    }
  }, [activeSlug, branding, supabase, userId])

  useEffect(() => {
    render()
  }, [render, refreshKey])

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  async function addSkill(suggestion: Suggestion) {
    const { error } = await supabase.from('skills').insert({ user_id: userId, name: suggestion.name, category: siteCategoryForGroup(suggestion.group), level: 70, order_index: 99, show_in_cv: true })
    if (error) return toast.error(error.message || 'Could not add the skill')
    toast.success(`Added “${suggestion.name}” to your skills`)
    render()
  }

  const { loading, url, blob, fileName, pages, warnings, suggestions, error } = state
  const counts = warnings.reduce<Record<string, number>>((acc, item) => ({ ...acc, [item.level]: (acc[item.level] || 0) + 1 }), {})

  return (
    <section className="card-dark space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-base font-bold text-black">Preview &amp; checks</h2>
        {variants.length > 0 && (
          <select value={activeSlug} onChange={(e) => setSlug(e.target.value)} className="input-dark w-auto py-1.5" aria-label="Variant to preview">
            {!defaultSlug && <option value="">All “In CV” items</option>}
            {variants.map((variant) => <option key={variant.id} value={variant.slug}>{variant.name}</option>)}
          </select>
        )}
        <button type="button" onClick={render} disabled={loading} className="btn-secondary px-3 py-1.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
        <button type="button" onClick={() => blob && saveBlob(blob, fileName)} disabled={!blob} className="btn-primary px-3 py-1.5 text-xs">
          <Download className="h-3.5 w-3.5" /> Download
        </button>
      </div>

      <p className="text-xs text-black/55">
        Same renderer as the downloaded PDF. Your preview always includes your phone number; the public CV follows the “hide phone” setting.{' '}
        <a className="font-medium text-violet-700 underline" href={`/${username}/cv${activeSlug ? `?v=${encodeURIComponent(activeSlug)}` : ''}`} target="_blank" rel="noopener noreferrer">
          Open public CV
        </a>
      </p>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {pages !== null && (
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className={`rounded-full px-2.5 py-1 ${pages > 1 ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>
            {pages} page{pages === 1 ? '' : 's'} {pages > 1 ? '(target: 1)' : '✓'}
          </span>
          {counts.error > 0 && <span className="rounded-full bg-red-100 px-2.5 py-1 text-red-800">{counts.error} to fix</span>}
          {counts.warn > 0 && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">{counts.warn} warnings</span>}
          {counts.info > 0 && <span className="rounded-full bg-black/5 px-2.5 py-1 text-black/65">{counts.info} tips</span>}
        </div>
      )}

      {warnings.length > 0 && (
        <ul className="space-y-1.5 rounded-lg border border-black/10 bg-[#fafafa] p-3 text-sm">
          {warnings.map((warning, index) => {
            const { icon: Icon, className } = LEVEL_STYLE[warning.level]
            return (
              <li key={index} className={`flex gap-2 ${className}`}>
                <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span>{warning.message}</span>
              </li>
            )
          })}
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-black/55">Skills found in your CV projects’ tech stack but missing from your skills:</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((suggestion) => (
              <button key={suggestion.name} type="button" onClick={() => addSkill(suggestion)} className="flex items-center gap-1 rounded-full border border-black/15 px-2.5 py-1 text-xs text-black/70 hover:border-violet-400 hover:text-violet-700" title={skillGroupLabel(suggestion.group)}>
                <Plus className="h-3 w-3" /> {suggestion.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {url ? (
        <iframe title="CV preview" src={url} className="aspect-[1/1.414] w-full rounded-lg border border-black/10 bg-white" />
      ) : (
        loading && <p className="text-sm text-black/55">Rendering the CV…</p>
      )}
      <p className="text-[11px] text-black/45">
        Limits: {MAX_CV_EXPERIENCES} experiences and {MAX_CV_PROJECTS} projects per variant, project titles up to ~{MAX_CV_TITLE_LENGTH} characters.
      </p>
    </section>
  )
}
