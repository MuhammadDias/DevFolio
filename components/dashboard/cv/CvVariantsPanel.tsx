'use client'
// components/dashboard/cv/CvVariantsPanel.tsx
// One CV per kind of job, each with its own headline, target role, summary and item selection.
import { useEffect, useState } from 'react'
import toast from '@/lib/toast'
import { ExternalLink, Plus } from 'lucide-react'
import type { CvVariant } from '@/lib/types'
import { getCandidateContext, generateCvText, profileSummaryRequest } from '@/lib/cv/cvAi'
import { byRecency, MAX_CV_EXPERIENCES, MAX_CV_PROJECTS } from '@/lib/cv/cvModel'
import { AiButton, confirmDelete, Field, RowActions } from '../fields'
import { useSupabase } from '../useCvAi'
import LimitNotice, { atLimit } from '../LimitNotice'

const slugify = (value: string) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)

type Draft = { id: string | null; name: string; slug: string; headline: string; target_role: string; summary: string; project_ids: string[]; experience_ids: string[]; is_default: boolean }
const EMPTY: Draft = { id: null, name: '', slug: '', headline: '', target_role: '', summary: '', project_ids: [], experience_ids: [], is_default: false }

type Item = { id: string; label: string; meta?: string }

/** Pick up to `max` ids; the click order is the order in the CV. */
function ItemPicker({ title, items, selected, max, onChange }: { title: string; items: Item[]; selected: string[]; max: number; onChange: (ids: string[]) => void }) {
  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter((item) => item !== id))
    else if (selected.length < max) onChange([...selected, id])
  }
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 text-xs font-medium text-black/60">{title}: {selected.length}/{max} selected</legend>
      <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-black/10 bg-[#fafafa] p-2">
        {items.length === 0 && <p className="text-xs text-black/50">Nothing to pick yet.</p>}
        {items.map((item) => {
          const position = selected.indexOf(item.id)
          const checked = position !== -1
          const disabled = !checked && selected.length >= max
          return (
            <label key={item.id} className={`flex cursor-pointer items-start gap-2 rounded px-1 py-0.5 text-sm ${disabled ? 'opacity-40' : 'text-black/80 hover:bg-white'}`}>
              <input type="checkbox" className="mt-1 accent-violet-600" checked={checked} disabled={disabled} onChange={() => toggle(item.id)} />
              <span className="flex-1">
                {checked && <span className="mr-1 text-xs font-semibold text-violet-700">#{position + 1}</span>}
                {item.label}
                {item.meta && <span className="text-black/45"> · {item.meta}</span>}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export default function CvVariantsPanel({ userId, username, variants, onChanged, limit = null }: { userId: string; username: string; variants: CvVariant[]; onChanged: () => void; limit?: number | null }) {
  const supabase = useSupabase()
  const [projects, setProjects] = useState<Item[]>([])
  const [experiences, setExperiences] = useState<Item[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [writing, setWriting] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('portfolio_items').select('id, title, cv_title, order_index').eq('user_id', userId).order('order_index', { ascending: true }),
      supabase.from('experiences').select('id, position, company, start_date, end_date, is_current').eq('user_id', userId),
    ]).then(([p, e]) => {
      setProjects((p.data || []).map((row) => ({ id: row.id, label: (row.cv_title || row.title || '').trim() })))
      setExperiences(
        (e.data || [])
          .map((row) => ({ ...row, current: row.is_current }))
          .sort(byRecency)
          .map((row) => ({ id: row.id, label: row.position, meta: row.company }))
      )
    })
  }, [supabase, userId])

  const startNew = () => setDraft({ ...EMPTY, is_default: variants.length === 0 })
  const edit = (variant: CvVariant) =>
    setDraft({
      id: variant.id, name: variant.name, slug: variant.slug,
      headline: variant.headline || '', target_role: variant.target_role || '', summary: variant.summary || '',
      project_ids: Array.isArray(variant.project_ids) ? variant.project_ids : [],
      experience_ids: Array.isArray(variant.experience_ids) ? variant.experience_ids : [],
      is_default: variant.is_default,
    })

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!draft || saving) return
    const slug = slugify(draft.slug || draft.name)
    if (!draft.name.trim() || !slug) return toast.error('Give the variant a name.')
    if (variants.some((variant) => variant.slug === slug && variant.id !== draft.id)) return toast.error(`Another variant already uses the link “${slug}”.`)
    setSaving(true)
    try {
      const payload = {
        user_id: userId,
        name: draft.name.trim(),
        slug,
        headline: draft.headline.trim() || null,
        target_role: draft.target_role.trim() || null,
        summary: draft.summary.trim() || null,
        project_ids: draft.project_ids,
        experience_ids: draft.experience_ids,
        is_default: draft.is_default,
        updated_at: new Date().toISOString(),
      }
      if (payload.is_default) {
        // Only one default variant per user.
        let reset = supabase.from('cv_variants').update({ is_default: false }).eq('user_id', userId)
        if (draft.id) reset = reset.neq('id', draft.id)
        const { error } = await reset
        if (error) throw error
      }
      const { error } = draft.id
        ? await supabase.from('cv_variants').update(payload).eq('id', draft.id)
        : await supabase.from('cv_variants').insert({ ...payload, sort_order: variants.length })
      if (error) throw error
      toast.success('CV variant saved')
      setDraft(null)
      onChanged()
    } catch (error: any) {
      toast.error(error.message || 'Failed to save the variant')
    } finally {
      setSaving(false)
    }
  }

  async function remove(variant: CvVariant) {
    if (!confirmDelete(`the CV variant “${variant.name}” (projects and experience stay)`)) return
    const { error } = await supabase.from('cv_variants').delete().eq('id', variant.id)
    if (error) return toast.error(error.message)
    toast.success('Variant deleted')
    if (draft?.id === variant.id) setDraft(null)
    onChanged()
  }

  async function writeSummary() {
    if (!draft || writing) return
    setWriting(true)
    try {
      const context = await getCandidateContext(supabase, userId, draft)
      const request = await profileSummaryRequest(supabase, userId, context, { candidate: { headline: draft.headline, target_role: draft.target_role, summary: draft.summary } })
      const result = await generateCvText(request)
      setDraft((prev) => (prev ? { ...prev, summary: result.summary } : prev))
      toast.success('Summary written. Review it, then save.')
    } catch (error: any) {
      toast.error(error.message || 'AI request failed')
    } finally {
      setWriting(false)
    }
  }

  return (
    <section className="card-dark space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-black">CV variants</h2>
          <p className="mt-1 text-xs text-black/55">
            One CV per kind of job (e.g. “Developer” and “Design”), each with its own headline, target role, summary and at most {MAX_CV_EXPERIENCES} experiences and {MAX_CV_PROJECTS} projects. Without variants the CV shows every item marked “In CV”.
          </p>
        </div>
        {!draft && (
          <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
            <button type="button" onClick={startNew} disabled={atLimit(variants.length, limit)} className="btn-secondary text-xs disabled:opacity-50">
              <Plus className="h-4 w-4" /> New variant
            </button>
            <LimitNotice used={variants.length} limit={limit} noun="variants" />
          </div>
        )}
      </div>

      {!draft && variants.length > 0 && (
        <ul className="divide-y divide-black/10 rounded-lg border border-black/10">
          {variants.map((variant) => (
            <li key={variant.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-black">
                  {variant.name} {variant.is_default && <span className="badge ml-1 align-middle text-[10px]">default</span>}
                </p>
                <p className="truncate text-xs text-black/50">
                  /{username}/cv?v={variant.slug} · {(variant.experience_ids || []).length} exp · {(variant.project_ids || []).length} projects
                </p>
              </div>
              <a href={`/${username}/cv?v=${encodeURIComponent(variant.slug)}`} target="_blank" rel="noopener noreferrer" className="rounded p-2 text-black/50 hover:text-black" aria-label={`Open ${variant.name}`}>
                <ExternalLink className="h-4 w-4" />
              </a>
              <RowActions onEdit={() => edit(variant)} onDelete={() => remove(variant)} label={variant.name} />
            </li>
          ))}
        </ul>
      )}

      {draft && (
        <form onSubmit={save} className="space-y-3 rounded-lg border border-violet-200 bg-violet-50/30 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Name *">
              <input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value, slug: draft.id ? draft.slug : slugify(e.target.value) })} className="input-dark" placeholder="e.g. Developer" />
            </Field>
            <Field label="Link" hint={`/${username}/cv?v=${draft.slug || '…'}`}>
              <input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })} className="input-dark" placeholder="developer" />
            </Field>
            <Field label="Headline">
              <input value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} className="input-dark" placeholder="e.g. Frontend Developer" />
            </Field>
            <Field label="Target role">
              <input value={draft.target_role} onChange={(e) => setDraft({ ...draft, target_role: e.target.value })} className="input-dark" placeholder="Job you apply for" />
            </Field>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-end justify-between gap-2">
              <label htmlFor="variant-summary" className="text-xs font-medium text-black/60">Summary for this variant. Empty = the CV summary.</label>
              <AiButton onClick={writeSummary} busy={writing}>{writing ? 'Writing…' : draft.summary.trim() ? 'Improve with AI' : 'Write with AI'}</AiButton>
            </div>
            <textarea id="variant-summary" rows={3} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} className="input-dark resize-y" />
          </div>
          <ItemPicker title="Experience (shown newest first)" items={experiences} selected={draft.experience_ids} max={MAX_CV_EXPERIENCES} onChange={(ids) => setDraft({ ...draft, experience_ids: ids })} />
          <ItemPicker title="Projects (in the order you tick them)" items={projects} selected={draft.project_ids} max={MAX_CV_PROJECTS} onChange={(ids) => setDraft({ ...draft, project_ids: ids })} />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-black/75">
            <input type="checkbox" className="accent-violet-600" checked={draft.is_default} onChange={(e) => setDraft({ ...draft, is_default: e.target.checked })} />
            Default variant (shown at /{username}/cv)
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : 'Save variant'}</button>
            <button type="button" onClick={() => setDraft(null)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}
    </section>
  )
}
