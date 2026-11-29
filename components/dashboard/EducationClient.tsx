'use client'
// components/dashboard/EducationClient.tsx
import { useState } from 'react'
import toast from 'react-hot-toast'
import { GraduationCap } from 'lucide-react'
import type { Education } from '@/lib/types'
import { blankToNull } from '@/lib/categories'
import { byRecency } from '@/lib/cv/cvModel'
import { confirmDelete, CvToggle, EmptyState, Field, FormActions, Modal, RowActions, ShowInCvCheckbox } from './fields'
import { useSupabase } from './useCvAi'

interface Props { initialEducation: Education[]; userId: string }

const EMPTY = { institution: '', degree: '', field: '', start_date: '', end_date: '', is_current: false, gpa: '', description: '', show_in_cv: true }
type Form = typeof EMPTY

const year = (d: string | null) => (d ? d.slice(0, 4) : '')
const sortRows = (rows: Education[]) => [...rows].sort((a, b) => byRecency({ ...a, current: a.is_current }, { ...b, current: b.is_current }))

export default function EducationClient({ initialEducation, userId }: Props) {
  const supabase = useSupabase()
  const [rows, setRows] = useState(() => sortRows(initialEducation))
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Education | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const patch = (values: Partial<Form>) => setForm((prev) => ({ ...prev, ...values }))
  const input = (name: keyof Form) => ({
    name,
    value: form[name] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch({ [name]: e.target.value } as Partial<Form>),
  })

  function openAdd() { setEditing(null); setForm(EMPTY); setShowForm(true) }
  function openEdit(row: Education) {
    setEditing(row)
    setForm({
      institution: row.institution, degree: row.degree ?? '', field: row.field ?? '', start_date: row.start_date ?? '', end_date: row.end_date ?? '',
      is_current: row.is_current, gpa: row.gpa ?? '', description: row.description ?? '', show_in_cv: row.show_in_cv !== false,
    })
    setShowForm(true)
  }
  const close = () => setShowForm(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const payload = {
        ...blankToNull({
          institution: form.institution.trim(), degree: form.degree.trim(), field: form.field.trim(), gpa: form.gpa.trim(),
          description: form.description.trim(), start_date: form.start_date, end_date: form.end_date,
        }),
        is_current: form.is_current, show_in_cv: form.show_in_cv, user_id: userId,
      }
      if (editing) {
        const { data, error } = await supabase.from('education').update(payload).eq('id', editing.id).select().single()
        if (error) throw error
        setRows((prev) => sortRows(prev.map((r) => (r.id === editing.id ? data : r))))
        toast.success('Education updated')
      } else {
        const { data, error } = await supabase.from('education').insert(payload).select().single()
        if (error) throw error
        setRows((prev) => sortRows([data, ...prev]))
        toast.success('Education added')
      }
      setShowForm(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(row: Education) {
    if (!confirmDelete(`"${row.institution}"`)) return
    const { error } = await supabase.from('education').delete().eq('id', row.id)
    if (error) return toast.error(error.message)
    setRows((prev) => prev.filter((r) => r.id !== row.id))
    toast.success('Education deleted')
  }

  async function toggleCv(row: Education) {
    const next = row.show_in_cv === false
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, show_in_cv: next } : r)))
    const { error } = await supabase.from('education').update({ show_in_cv: next }).eq('id', row.id)
    if (error) {
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, show_in_cv: !next } : r)))
      toast.error(error.message)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <button onClick={openAdd} className="btn-primary">+ Add Education</button>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Education' : 'Add Education'} onClose={close}>
          <form onSubmit={handleSave} className="space-y-3">
            <Field label="School / University *">
              <input {...input('institution')} className="input-dark" required />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Degree">
                <input {...input('degree')} className="input-dark" placeholder="e.g. Bachelor, SMK" />
              </Field>
              <Field label="Field of study">
                <input {...input('field')} className="input-dark" placeholder="e.g. Informatics" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start">
                <input {...input('start_date')} type="date" className="input-dark" />
              </Field>
              <Field label={form.is_current ? 'Expected end' : 'End'}>
                <input {...input('end_date')} type="date" min={form.start_date || undefined} className="input-dark" />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-black/65">
              <input type="checkbox" checked={form.is_current} onChange={(e) => patch({ is_current: e.target.checked })} className="accent-violet-600" />
              I currently study here
            </label>
            <Field label="GPA (optional)">
              <input {...input('gpa')} className="input-dark" placeholder="e.g. 3.75/4.00" />
            </Field>
            <Field label="Notes (optional)" hint="Achievements, thesis, organisations; one per line.">
              <textarea {...input('description')} rows={3} className="input-dark resize-y" />
            </Field>
            <ShowInCvCheckbox checked={form.show_in_cv} onChange={(show_in_cv) => patch({ show_in_cv })} />
            <FormActions saving={saving} onCancel={close} />
          </form>
        </Modal>
      )}

      {rows.length === 0 ? (
        <EmptyState icon={<GraduationCap className="h-10 w-10" />} title="No education added yet" text="Add your school or university. It also appears in your CV." />
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.id} className="card-dark flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="font-bold text-black">{row.institution}</h3>
                {(row.degree || row.field) && <p className="text-sm font-medium text-violet-700">{[row.degree, row.field].filter(Boolean).join(', ')}</p>}
                <p className="mt-1 text-xs text-black/55">
                  {year(row.start_date)}{row.start_date ? ' – ' : ''}{row.is_current ? `${year(row.end_date) || 'Present'}${row.end_date ? ' (expected)' : ''}` : year(row.end_date)}
                  {row.gpa && ` · GPA ${row.gpa}`}
                </p>
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5">
                <CvToggle checked={row.show_in_cv !== false} onToggle={() => toggleCv(row)} label={row.institution} />
                <RowActions onEdit={() => openEdit(row)} onDelete={() => handleDelete(row)} label={row.institution} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
