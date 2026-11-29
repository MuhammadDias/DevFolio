'use client'
// components/dashboard/CertificationsClient.tsx
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Award, ExternalLink } from 'lucide-react'
import type { Certification } from '@/lib/types'
import { blankToNull } from '@/lib/categories'
import { confirmDelete, CvToggle, EmptyState, Field, FormActions, Modal, RowActions, ShowInCvCheckbox } from './fields'
import { formatMonth } from '@/lib/skills'
import { firstUnsafeUrl, safeHref } from '@/lib/safeUrl'
import { useSupabase } from './useCvAi'

interface Props { initialCertifications: Certification[]; userId: string }

const EMPTY = { name: '', issuer: '', issue_date: '', credential_url: '', show_in_cv: true }
type Form = typeof EMPTY

const sortRows = (rows: Certification[]) => [...rows].sort((a, b) => (b.issue_date || '').localeCompare(a.issue_date || ''))

export default function CertificationsClient({ initialCertifications, userId }: Props) {
  const supabase = useSupabase()
  const [rows, setRows] = useState(() => sortRows(initialCertifications))
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Certification | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const patch = (values: Partial<Form>) => setForm((prev) => ({ ...prev, ...values }))

  function openAdd() { setEditing(null); setForm(EMPTY); setShowForm(true) }
  function openEdit(row: Certification) {
    setEditing(row)
    setForm({ name: row.name, issuer: row.issuer ?? '', issue_date: row.issue_date ?? '', credential_url: row.credential_url ?? '', show_in_cv: row.show_in_cv !== false })
    setShowForm(true)
  }
  const close = () => setShowForm(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    const urlError = firstUnsafeUrl({ 'Credential URL': form.credential_url })
    if (urlError) return toast.error(urlError)
    setSaving(true)
    try {
      const payload = {
        ...blankToNull({ name: form.name.trim(), issuer: form.issuer.trim(), issue_date: form.issue_date, credential_url: safeHref(form.credential_url) ?? '' }),
        show_in_cv: form.show_in_cv, user_id: userId,
      }
      if (editing) {
        const { data, error } = await supabase.from('certifications').update(payload).eq('id', editing.id).select().single()
        if (error) throw error
        setRows((prev) => sortRows(prev.map((r) => (r.id === editing.id ? data : r))))
        toast.success('Certification updated')
      } else {
        const { data, error } = await supabase.from('certifications').insert(payload).select().single()
        if (error) throw error
        setRows((prev) => sortRows([data, ...prev]))
        toast.success('Certification added')
      }
      setShowForm(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(row: Certification) {
    if (!confirmDelete(`"${row.name}"`)) return
    const { error } = await supabase.from('certifications').delete().eq('id', row.id)
    if (error) return toast.error(error.message)
    setRows((prev) => prev.filter((r) => r.id !== row.id))
    toast.success('Certification deleted')
  }

  async function toggleCv(row: Certification) {
    const next = row.show_in_cv === false
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, show_in_cv: next } : r)))
    const { error } = await supabase.from('certifications').update({ show_in_cv: next }).eq('id', row.id)
    if (error) {
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, show_in_cv: !next } : r)))
      toast.error(error.message)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <button onClick={openAdd} className="btn-primary">+ Add Certification</button>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Certification' : 'Add Certification'} onClose={close}>
          <form onSubmit={handleSave} className="space-y-3">
            <Field label="Certificate name *">
              <input value={form.name} onChange={(e) => patch({ name: e.target.value })} className="input-dark" required />
            </Field>
            <Field label="Issuer">
              <input value={form.issuer} onChange={(e) => patch({ issuer: e.target.value })} className="input-dark" placeholder="e.g. Dicoding, Google" />
            </Field>
            <Field label="Issue date">
              <input type="date" value={form.issue_date} onChange={(e) => patch({ issue_date: e.target.value })} className="input-dark" />
            </Field>
            <Field label="Credential URL (optional)">
              <input type="url" value={form.credential_url} onChange={(e) => patch({ credential_url: e.target.value })} className="input-dark" placeholder="https://…" />
            </Field>
            <ShowInCvCheckbox checked={form.show_in_cv} onChange={(show_in_cv) => patch({ show_in_cv })} />
            <FormActions saving={saving} onCancel={close} />
          </form>
        </Modal>
      )}

      {rows.length === 0 ? (
        <EmptyState icon={<Award className="h-10 w-10" />} title="No certifications yet" />
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.id} className="card-dark flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="font-bold text-black">{row.name}</h3>
                <p className="text-sm text-black/60">
                  {[row.issuer, formatMonth(row.issue_date)].filter(Boolean).join(' · ')}
                </p>
                {safeHref(row.credential_url) && (
                  <a href={safeHref(row.credential_url)!} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline">
                    View credential <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5">
                <CvToggle checked={row.show_in_cv !== false} onToggle={() => toggleCv(row)} label={row.name} />
                <RowActions onEdit={() => openEdit(row)} onDelete={() => handleDelete(row)} label={row.name} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
