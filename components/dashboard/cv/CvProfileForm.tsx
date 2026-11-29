'use client'
// components/dashboard/cv/CvProfileForm.tsx — CV-only details + bulk "write CV text with AI".
import { useState } from 'react'
import toast from 'react-hot-toast'
import { ExternalLink, Sparkles } from 'lucide-react'
import type { CvVariant } from '@/lib/types'
import type { CvForm } from './initialCvForm'
import { blankToNull } from '@/lib/categories'
import { generateAllCvText, profileSummaryRequest } from '@/lib/cv/cvAi'
import { AiButton, Field, LanguagesEditor } from '../fields'
import { useCvAi } from '../useCvAi'


interface Props {
  userId: string
  username: string
  initial: CvForm
  variants: CvVariant[]
  onSaved: () => void
}


export default function CvProfileForm({ userId, username, initial, variants, onSaved }: Props) {
  const { busy, run, supabase } = useCvAi(userId)
  const [form, setForm] = useState<CvForm>(initial)
  const [saving, setSaving] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkVariant, setBulkVariant] = useState('')
  const [force, setForce] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number; current: string | null } | null>(null)

  const patch = (values: Partial<CvForm>) => setForm((prev) => ({ ...prev, ...values }))
  const text = (name: keyof CvForm) => ({
    value: form[name] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch({ [name]: e.target.value } as Partial<CvForm>),
  })

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const phone = form.phone.trim() || null
      const languages = form.languages.filter((row) => row.name.trim()).map((row) => ({ name: row.name.trim(), level: row.level.trim() }))
      const row = {
        ...blankToNull({
          full_name: form.full_name.trim(), headline: form.headline.trim(), target_role: form.target_role.trim(), summary: form.summary.trim(),
          email: form.email.trim(), location: form.location.trim(), linkedin: form.linkedin.trim(), github: form.github.trim(), website: form.website.trim(),
        }),
        user_id: userId,
        // The public row only keeps the phone when it may be shown on the public CV.
        phone: form.hide_phone_public ? null : phone,
        languages,
        cv_language: form.cv_language,
        education_first: form.education_first,
        hide_phone_public: form.hide_phone_public,
        updated_at: new Date().toISOString(),
      }
      const { error } = await supabase.from('cv_profiles').upsert(row, { onConflict: 'user_id' })
      if (error) throw error
      const { error: privateError } = await supabase
        .from('cv_private')
        .upsert({ user_id: userId, phone, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      if (privateError && form.hide_phone_public) throw privateError
      patch({ languages })
      toast.success('CV details saved')
      onSaved()
    } catch (error: any) {
      toast.error(error.message || 'Failed to save CV details')
    } finally {
      setSaving(false)
    }
  }

  // Uses what is typed right now, even before it is saved.
  const writeSummary = () =>
    run(
      'summary',
      (context) =>
        profileSummaryRequest(supabase, userId, context, {
          cv_language: form.cv_language,
          candidate: { headline: form.headline, target_role: form.target_role, summary: form.summary, location: form.location },
        }),
      (result) => patch({ summary: result.summary })
    )

  async function handleGenerateAll() {
    if (bulkBusy || busy) return
    setBulkBusy(true)
    setProgress({ done: 0, total: 0, current: null })
    try {
      const variant = variants.find((item) => item.slug === bulkVariant) || null
      const { total, failed, skipped } = await generateAllCvText({ supabase, userId, variant, force, onProgress: setProgress })
      const notes = [
        skipped.edited.length && `${skipped.edited.length} edited by hand (kept)`,
        skipped.unchanged && `${skipped.unchanged} unchanged`,
        skipped.legacy && `${skipped.legacy} with older CV text (tick “Rewrite” to redo)`,
      ].filter(Boolean).join(', ')
      if (total === 0) toast.success(`Nothing to write.${notes ? ` Skipped: ${notes}.` : ''}`, { duration: 7000 })
      else if (failed.length === 0) toast.success(`CV text written for ${total} item${total === 1 ? '' : 's'}.${notes ? ` Skipped: ${notes}.` : ''}`, { duration: 7000 })
      else toast.error(`${total - failed.length} of ${total} done. Failed: ${failed.map((item) => item.label).join(', ')} (${failed[0].message})`, { duration: 8000 })
      onSaved()
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate CV text')
    } finally {
      setBulkBusy(false)
      setProgress(null)
    }
  }

  return (
    <div className="card-dark space-y-6">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-black">CV details</h2>
            <p className="mt-1 text-xs text-black/55">
              The CV is built from your projects, experience, skills, education and certifications. Use <strong>In CV</strong> on each item to choose what appears. Fill in what only the CV needs.
            </p>
          </div>
          <a href={`/${username}/cv`} target="_blank" rel="noopener noreferrer" className="btn-secondary flex-shrink-0 text-xs">
            <ExternalLink className="h-4 w-4" /> Public CV
          </a>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Full name"><input {...text('full_name')} className="input-dark" /></Field>
          </div>
          <Field label="Headline"><input {...text('headline')} className="input-dark" placeholder="e.g. Frontend Developer" /></Field>
          <Field label="Target role" hint="The AI focuses CV text on this job."><input {...text('target_role')} className="input-dark" placeholder="Job you are applying for" /></Field>
          <Field label="Email"><input {...text('email')} type="email" className="input-dark" /></Field>
          <Field label="Phone"><input {...text('phone')} type="tel" className="input-dark" placeholder="+62 812…" /></Field>
          <Field label="Location"><input {...text('location')} className="input-dark" placeholder="City, Country" /></Field>
          <Field label="Website"><input {...text('website')} className="input-dark" placeholder="yoursite.com" /></Field>
          <Field label="LinkedIn"><input {...text('linkedin')} className="input-dark" placeholder="linkedin.com/in/you" /></Field>
          <Field label="GitHub"><input {...text('github')} className="input-dark" placeholder="github.com/you" /></Field>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="cv-summary" className="text-xs font-medium text-black/60">Professional summary: 2–3 sentences. Empty = your profile bio.</label>
            <AiButton onClick={writeSummary} busy={busy === 'summary'} disabled={Boolean(busy) || bulkBusy}>
              {busy === 'summary' ? 'Writing…' : form.summary.trim() ? 'Improve with AI' : 'Write with AI'}
            </AiButton>
          </div>
          <textarea id="cv-summary" rows={5} {...text('summary')} className="input-dark resize-y" />
        </div>

        <LanguagesEditor value={form.languages} onChange={(languages) => patch({ languages })} />

        <Field label="Section headings language">
          <select value={form.cv_language} onChange={(e) => patch({ cv_language: e.target.value === 'id' ? 'id' : 'en' })} className="input-dark">
            <option value="en">English (Work Experience, Education…)</option>
            <option value="id">Bahasa Indonesia (Pengalaman Kerja, Pendidikan…)</option>
          </select>
        </Field>

        <label className="flex cursor-pointer items-start gap-2 text-sm text-black/75">
          <input type="checkbox" className="mt-1 accent-violet-600" checked={form.education_first} onChange={(e) => patch({ education_first: e.target.checked })} />
          <span>
            Education right after the summary
            <span className="block text-xs text-black/50">For students and fresh graduates: Summary → Education → Experience → Projects → Skills.</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-black/75">
          <input type="checkbox" className="mt-1 accent-violet-600" checked={form.hide_phone_public} onChange={(e) => patch({ hide_phone_public: e.target.checked })} />
          <span>
            Hide my phone number on the public CV
            <span className="block text-xs text-black/50">The number is then stored only in a private table. Your preview below still includes it, so you can download a CV with your number.</span>
          </span>
        </label>

        <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? 'Saving…' : 'Save CV details'}</button>
      </form>

      <div className="space-y-3 border-t border-black/10 pt-5">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-black"><Sparkles className="h-4 w-4 text-violet-700" /> Write CV text for projects &amp; experience</h3>
          <p className="mt-1 text-xs text-black/55">
            The AI turns each project and experience shown in the CV into a short summary and bullet points, focused on the target role. Save the CV details first so the AI uses them. You can edit every result on the Projects and Experience pages.
          </p>
        </div>
        {variants.length > 0 && (
          <Field label="Write for">
            <select value={bulkVariant} onChange={(e) => setBulkVariant(e.target.value)} className="input-dark" disabled={bulkBusy}>
              <option value="">All items marked “In CV”</option>
              {variants.map((variant) => (
                <option key={variant.id} value={variant.slug}>
                  Variant: {variant.name}{variant.target_role ? ` (${variant.target_role})` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}
        <label className="flex cursor-pointer items-start gap-2 text-sm text-black/75">
          <input type="checkbox" className="mt-1 accent-violet-600" checked={force} onChange={(e) => setForce(e.target.checked)} disabled={bulkBusy} />
          <span>
            Rewrite items even if nothing changed
            <span className="block text-xs text-black/50">Items are skipped when their data has not changed since the last AI run. Text you edited by hand is never overwritten.</span>
          </span>
        </label>
        <AiButton onClick={handleGenerateAll} busy={bulkBusy} disabled={Boolean(busy)} full>
          {bulkBusy && progress?.total ? `Writing ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : bulkBusy ? 'Preparing…' : 'Write CV text with AI'}
        </AiButton>
        {bulkBusy && progress?.current && <p className="truncate text-xs text-black/55" aria-live="polite">Now: {progress.current}</p>}
      </div>
    </div>
  )
}
