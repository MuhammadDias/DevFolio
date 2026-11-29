'use client'
// components/dashboard/SkillsClient.tsx
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Zap } from 'lucide-react'
import type { Skill } from '@/lib/types'
import { confirmDelete, CvToggle, EmptyState, Field, FormActions, Modal, RowActions, ShowInCvCheckbox } from './fields'
import { useSupabase } from './useCvAi'
import { levelLabel, SKILL_CATEGORIES } from '@/lib/skills'

interface Props { initialSkills: Skill[]; userId: string }

const EMPTY = { name: '', category: 'Frontend', level: 60, icon: '', order_index: 0, show_in_cv: true }
type Form = typeof EMPTY

const sortSkills = (rows: Skill[]) => [...rows].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0) || (b.level ?? 0) - (a.level ?? 0) || a.name.localeCompare(b.name))

export default function SkillsClient({ initialSkills, userId }: Props) {
  const supabase = useSupabase()
  const [skills, setSkills] = useState(() => sortSkills(initialSkills))
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Skill | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const patch = (values: Partial<Form>) => setForm((prev) => ({ ...prev, ...values }))

  function openAdd() { setEditing(null); setForm(EMPTY); setShowForm(true) }
  function openEdit(s: Skill) {
    setEditing(s)
    setForm({ name: s.name, category: s.category ?? 'Other', level: s.level ?? 60, icon: s.icon ?? '', order_index: s.order_index ?? 0, show_in_cv: s.show_in_cv !== false })
    setShowForm(true)
  }
  const close = () => setShowForm(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(), category: form.category, level: Math.max(0, Math.min(100, Number(form.level) || 0)),
        icon: form.icon.trim() || null, order_index: Number(form.order_index) || 0, show_in_cv: form.show_in_cv, user_id: userId,
      }
      if (editing) {
        const { data, error } = await supabase.from('skills').update(payload).eq('id', editing.id).select().single()
        if (error) throw error
        setSkills((prev) => sortSkills(prev.map((s) => (s.id === editing.id ? data : s))))
        toast.success('Skill updated')
      } else {
        const { data, error } = await supabase.from('skills').insert(payload).select().single()
        if (error) throw error
        setSkills((prev) => sortSkills([...prev, data]))
        toast.success('Skill added')
      }
      setShowForm(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed to save skill')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(s: Skill) {
    if (!confirmDelete(`"${s.name}"`)) return
    const { error } = await supabase.from('skills').delete().eq('id', s.id)
    if (error) return toast.error(error.message)
    setSkills((prev) => prev.filter((item) => item.id !== s.id))
    toast.success('Skill deleted')
  }

  async function toggleCv(s: Skill) {
    const next = s.show_in_cv === false
    setSkills((prev) => prev.map((item) => (item.id === s.id ? { ...item, show_in_cv: next } : item)))
    const { error } = await supabase.from('skills').update({ show_in_cv: next }).eq('id', s.id)
    if (error) {
      setSkills((prev) => prev.map((item) => (item.id === s.id ? { ...item, show_in_cv: !next } : item)))
      toast.error(error.message)
    }
  }

  const grouped = skills.reduce<Record<string, Skill[]>>((acc, s) => {
    const cat = s.category ?? 'Other'
    ;(acc[cat] = acc[cat] ?? []).push(s)
    return acc
  }, {})

  return (
    <div>
      <div className="mb-6">
        <button onClick={openAdd} className="btn-primary">+ Add Skill</button>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Skill' : 'Add Skill'} onClose={close}>
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Skill Name *">
              <input value={form.name} onChange={(e) => patch({ name: e.target.value })} className="input-dark" required placeholder="e.g. React" />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => patch({ category: e.target.value })} className="input-dark cursor-pointer">
                {SKILL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <div>
              <div className="mb-2 flex items-center justify-between text-xs text-black/60">
                <span>Level</span>
                <span className="font-semibold text-violet-700">{form.level}% · {levelLabel(form.level)}</span>
              </div>
              <input type="range" min={0} max={100} step={5} value={form.level} onChange={(e) => patch({ level: Number(e.target.value) })} className="w-full accent-violet-600" aria-label="Level" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Icon (emoji, optional)">
                <input value={form.icon} onChange={(e) => patch({ icon: e.target.value })} className="input-dark" maxLength={4} placeholder="⚛️" />
              </Field>
              <Field label="Display order">
                <input type="number" value={form.order_index} onChange={(e) => patch({ order_index: Number(e.target.value) })} className="input-dark" />
              </Field>
            </div>
            <ShowInCvCheckbox checked={form.show_in_cv} onChange={(show_in_cv) => patch({ show_in_cv })} />
            <FormActions saving={saving} onCancel={close} />
          </form>
        </Modal>
      )}

      {skills.length === 0 ? (
        <EmptyState icon={<Zap className="h-10 w-10" />} title="No skills added yet" />
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="card-dark">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-black/55">{category}</h3>
              <div className="space-y-3">
                {items.map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="w-32 flex-shrink-0 truncate text-sm text-black">{s.icon ? `${s.icon} ` : ''}{s.name}</span>
                    <div className="h-1.5 min-w-[80px] flex-1 overflow-hidden rounded-full bg-[#e5e5e5]" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.level ?? 0} aria-label={`${s.name} level`}>
                      <div className="h-full rounded-full bg-violet-600" style={{ width: `${s.level ?? 0}%` }} />
                    </div>
                    <span className="w-12 text-right text-xs tabular-nums text-black/55">{s.level ?? 0}%</span>
                    <div className="flex items-center gap-1.5">
                      <CvToggle checked={s.show_in_cv !== false} onToggle={() => toggleCv(s)} label={s.name} />
                      <RowActions onEdit={() => openEdit(s)} onDelete={() => handleDelete(s)} label={s.name} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
