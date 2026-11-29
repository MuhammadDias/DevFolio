'use client'
// components/dashboard/ExperiencesClient.tsx
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Briefcase, Sparkles } from 'lucide-react'
import type { Experience } from '@/lib/types'
import { blankToNull, splitCategories, uniqueCategories } from '@/lib/categories'
import { aiRecord, cvTextState, experienceRequest, linesToBullets, toBulletList } from '@/lib/cv/cvAi'
import { byRecency } from '@/lib/cv/cvModel'
import { CategoryInput, confirmDelete, CvTextFields, CvToggle, EmptyState, Field, FormActions, Modal, RowActions, ShowInCvCheckbox } from './fields'
import { useCvAi } from './useCvAi'
import { formatMonth } from '@/lib/skills'

interface Props { initialExperiences: Experience[]; userId: string }

const EMPTY = {
  company: '', position: '', category: '', start_date: '', end_date: '',
  is_current: false, description: '', location: '',
  show_in_cv: true, cv_bullets: '', cv_ai: null as Experience['cv_ai'],
}
type Form = typeof EMPTY

const sortRows = (rows: Experience[]) => [...rows].sort((a, b) => byRecency({ ...a, current: a.is_current }, { ...b, current: b.is_current }))

export default function ExperiencesClient({ initialExperiences, userId }: Props) {
  const { busy: cvAiBusy, run: runCvAi, supabase } = useCvAi(userId)
  const [experiences, setExperiences] = useState(() => sortRows(initialExperiences))
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Experience | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const categoryOptions = useMemo(() => uniqueCategories(experiences), [experiences])
  const patch = (values: Partial<Form>) => setForm((prev) => ({ ...prev, ...values }))

  function openAdd() { setEditing(null); setForm(EMPTY); setShowForm(true) }
  function openEdit(ex: Experience) {
    setEditing(ex)
    setForm({
      company: ex.company, position: ex.position, category: ex.category ?? '',
      start_date: ex.start_date ?? '', end_date: ex.end_date ?? '',
      is_current: ex.is_current, description: ex.description ?? '', location: ex.location ?? '',
      show_in_cv: ex.show_in_cv !== false, cv_bullets: toBulletList(ex.cv_bullets).join('\n'), cv_ai: ex.cv_ai ?? null,
    })
    setShowForm(true)
  }
  const close = () => setShowForm(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      patch(name === 'is_current' ? { is_current: checked, end_date: checked ? '' : form.end_date } : ({ [name]: checked } as Partial<Form>))
    } else {
      patch({ [name]: value } as Partial<Form>)
    }
  }

  const writeCvText = () =>
    runCvAi(
      'experience',
      (context) => experienceRequest({ ...form, title: form.position, current: form.is_current }, context),
      (result, request) => patch({ cv_bullets: result.bullets.join('\n'), cv_ai: aiRecord(request, result) })
    )

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    if (!form.is_current && form.start_date && form.end_date && form.end_date < form.start_date) {
      toast.error('End date is before the start date.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...blankToNull({
          company: form.company.trim(), position: form.position.trim(), category: form.category,
          location: form.location.trim(), description: form.description.trim(), start_date: form.start_date,
          end_date: form.is_current ? '' : form.end_date,
        }),
        user_id: userId,
        is_current: form.is_current,
        show_in_cv: form.show_in_cv,
        cv_bullets: linesToBullets(form.cv_bullets),
        cv_ai: form.cv_ai,
      }
      if (editing) {
        const { data, error } = await supabase.from('experiences').update(payload).eq('id', editing.id).select().single()
        if (error) throw error
        setExperiences((prev) => sortRows(prev.map((ex) => (ex.id === editing.id ? data : ex))))
        toast.success('Experience updated')
      } else {
        const { data, error } = await supabase.from('experiences').insert(payload).select().single()
        if (error) throw error
        setExperiences((prev) => sortRows([data, ...prev]))
        toast.success('Experience added')
      }
      setShowForm(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed to save experience')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(ex: Experience) {
    if (!confirmDelete(`"${ex.position}" at ${ex.company}`)) return
    const { error } = await supabase.from('experiences').delete().eq('id', ex.id)
    if (error) return toast.error(error.message)
    setExperiences((prev) => prev.filter((item) => item.id !== ex.id))
    toast.success('Experience deleted')
  }

  async function toggleCv(ex: Experience) {
    const next = ex.show_in_cv === false
    setExperiences((prev) => prev.map((item) => (item.id === ex.id ? { ...item, show_in_cv: next } : item)))
    const { error } = await supabase.from('experiences').update({ show_in_cv: next }).eq('id', ex.id)
    if (error) {
      setExperiences((prev) => prev.map((item) => (item.id === ex.id ? { ...item, show_in_cv: !next } : item)))
      toast.error(error.message)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <button onClick={openAdd} className="btn-primary">+ Add Experience</button>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Experience' : 'Add Experience'} onClose={close} wide>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Position *">
                <input name="position" value={form.position} onChange={handleChange} className="input-dark" required />
              </Field>
              <Field label="Company *">
                <input name="company" value={form.company} onChange={handleChange} className="input-dark" required />
              </Field>
            </div>
            <Field label="Categories">
              <CategoryInput value={form.category} onChange={(category) => patch({ category })} options={categoryOptions} placeholder="e.g. Frontend, Internship, press Enter" />
            </Field>
            <Field label="Location">
              <input name="location" value={form.location} onChange={handleChange} className="input-dark" placeholder="City, Country / Remote" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start Date">
                <input name="start_date" type="date" value={form.start_date} onChange={handleChange} className="input-dark" />
              </Field>
              <Field label="End Date">
                <input name="end_date" type="date" value={form.end_date} min={form.start_date || undefined} onChange={handleChange} className="input-dark disabled:opacity-50" disabled={form.is_current} />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-black/65">
              <input type="checkbox" name="is_current" checked={form.is_current} onChange={handleChange} className="accent-violet-600" />
              I currently work here
            </label>
            <Field label="Description" hint="One achievement per line becomes a bullet point in the CV.">
              <textarea name="description" value={form.description} onChange={handleChange} className="input-dark resize-y" rows={4} placeholder="Describe your responsibilities and achievements…" />
            </Field>
            <ShowInCvCheckbox checked={form.show_in_cv} onChange={(show_in_cv) => patch({ show_in_cv })} />
            {form.show_in_cv && (
              <CvTextFields
                bullets={form.cv_bullets}
                onChange={patch}
                onGenerate={writeCvText}
                generating={cvAiBusy === 'experience'}
                canGenerate={Boolean(form.position.trim() || form.description.trim())}
                state={cvTextState({ cv_bullets: linesToBullets(form.cv_bullets), cv_ai: form.cv_ai })}
              />
            )}
            <FormActions saving={saving} onCancel={close} />
          </form>
        </Modal>
      )}

      {experiences.length === 0 ? (
        <EmptyState icon={<Briefcase className="h-10 w-10" />} title="No experience added yet" />
      ) : (
        <div className="space-y-3">
          {experiences.map((ex) => (
            <div key={ex.id} className="card-dark">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-bold text-black">{ex.position}</h3>
                  <p className="text-sm font-medium text-violet-700">{ex.company}</p>
                  {ex.location && <p className="mt-0.5 text-xs text-black/55">{ex.location}</p>}
                  <p className="mt-1 text-xs text-black/55">
                    {formatMonth(ex.start_date)} – {ex.is_current ? 'Present' : formatMonth(ex.end_date)}
                  </p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-1.5">
                  <CvToggle checked={ex.show_in_cv !== false} onToggle={() => toggleCv(ex)} label={ex.position} />
                  <RowActions onEdit={() => openEdit(ex)} onDelete={() => handleDelete(ex)} label={ex.position} />
                </div>
              </div>
              {(splitCategories(ex.category).length > 0 || toBulletList(ex.cv_bullets).length > 0) && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {splitCategories(ex.category).map((c) => (
                    <span key={c} className="rounded-full bg-black px-2 py-0.5 text-[11px] font-semibold text-white">{c}</span>
                  ))}
                  {toBulletList(ex.cv_bullets).length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-700"><Sparkles className="h-3 w-3" /> CV text</span>
                  )}
                </div>
              )}
              {ex.description && <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-black/55">{ex.description}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
