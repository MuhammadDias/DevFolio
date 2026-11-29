'use client'
// components/dashboard/fields.tsx
// Form building blocks shared by the dashboard pages.
import { useEffect, useState, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import { FileText, ImageIcon, Plus, Sparkles, X } from 'lucide-react'
import { splitCategories } from '@/lib/categories'
import { validateImage } from '@/lib/upload'

/* ── Layout ─────────────────────────────────────────────── */

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-black/10 bg-white p-5 sm:rounded-2xl sm:p-6 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-black">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-black/50 hover:bg-black/5 hover:text-black" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-black/60">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-black/50">{hint}</span>}
    </label>
  )
}

export function FormActions({ saving, onCancel, saveLabel = 'Save' }: { saving: boolean; onCancel?: () => void; saveLabel?: string }) {
  return (
    <div className="flex gap-2 pt-2">
      <button type="submit" disabled={saving} className="btn-primary flex-1">
        {saving ? 'Saving…' : saveLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">
          Cancel
        </button>
      )}
    </div>
  )
}

export function RowActions({ onEdit, onDelete, label }: { onEdit: () => void; onDelete: () => void; label: string }) {
  return (
    <div className="flex flex-shrink-0 gap-1.5">
      <button type="button" onClick={onEdit} className="rounded border border-black/15 px-2 py-1 text-xs text-black/60 transition-all hover:border-black/35 hover:text-black" aria-label={`Edit ${label}`}>
        Edit
      </button>
      <button type="button" onClick={onDelete} className="rounded border border-red-500/25 px-2 py-1 text-xs text-red-600 transition-all hover:border-red-500/50" aria-label={`Delete ${label}`}>
        Delete
      </button>
    </div>
  )
}

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div className="card-dark py-12 text-center text-black/55">
      <div className="mb-3 flex justify-center text-black/40">{icon}</div>
      <p className="font-medium text-black">{title}</p>
      {text && <p className="mt-1 text-sm">{text}</p>}
    </div>
  )
}

/* ── Image upload ───────────────────────────────────────── */

export function ImagePicker({
  label,
  file,
  currentUrl,
  onChange,
  onClear,
  round = false,
}: {
  label: string
  file: File | null
  currentUrl: string | null
  onChange: (file: File | null) => void
  onClear?: () => void
  round?: boolean
}) {
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const shown = preview || currentUrl

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-black/60">{label}</span>
      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-black/20 bg-[#fafafa] p-3 text-sm text-black/55 transition-colors hover:border-violet-400 hover:bg-violet-50/50">
        {shown ? (
          <img src={shown} alt="" className={`h-12 w-12 flex-shrink-0 border border-black/10 object-cover ${round ? 'rounded-full' : 'rounded-md'}`} />
        ) : (
          <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center border border-black/10 bg-white ${round ? 'rounded-full' : 'rounded-md'}`}>
            <ImageIcon className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">{file ? file.name : shown ? 'Click to replace image' : 'Click to upload (max 5 MB)'}</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          className="sr-only"
          onChange={(event) => {
            const picked = event.target.files?.[0] || null
            event.target.value = ''
            if (!picked) return
            const error = validateImage(picked)
            if (error) {
              toast.error(error)
              return
            }
            onChange(picked)
          }}
        />
      </label>
      <div className="flex gap-3 text-xs">
        {file && (
          <button type="button" onClick={() => onChange(null)} className="text-black/55 underline-offset-2 hover:text-black hover:underline">
            Remove selected file
          </button>
        )}
        {!file && currentUrl && onClear && (
          <button type="button" onClick={onClear} className="text-red-600 underline-offset-2 hover:underline">
            Remove image
          </button>
        )}
      </div>
    </div>
  )
}

/* ── Category chips ─────────────────────────────────────── */

/** Comma separated categories as chips. Pick an existing one or type a new one (Enter). */
export function CategoryInput({ value, onChange, options = [], placeholder = 'Type a category, press Enter' }: { value: string; onChange: (value: string) => void; options?: string[]; placeholder?: string }) {
  const [input, setInput] = useState('')
  const categories = splitCategories(value)
  const lower = categories.map((item) => item.toLowerCase())
  const suggestions = options.filter((option) => !lower.includes(option.toLowerCase()))

  const add = (raw: string) => {
    const next = raw.trim()
    if (next && !lower.includes(next.toLowerCase())) onChange([...categories, next].join(', '))
  }

  return (
    <div className="space-y-2">
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {categories.map((category) => (
            <span key={category} className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 py-0.5 pl-2.5 pr-1 text-xs text-violet-800">
              {category}
              <button type="button" onClick={() => onChange(categories.filter((item) => item !== category).join(', '))} className="rounded-full p-0.5 hover:bg-violet-200" aria-label={`Remove ${category}`}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        type="text"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault()
            add(input)
            setInput('')
          } else if (event.key === 'Backspace' && !input && categories.length) {
            onChange(categories.slice(0, -1).join(', '))
          }
        }}
        onBlur={() => {
          add(input)
          setInput('')
        }}
        placeholder={placeholder}
        className="input-dark"
        aria-label="Add category"
      />
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.slice(0, 12).map((option) => (
            <button key={option} type="button" onClick={() => add(option)} className="flex items-center gap-1 rounded-full border border-black/15 px-2.5 py-0.5 text-xs text-black/60 hover:border-violet-400 hover:text-violet-700">
              <Plus className="h-3 w-3" /> {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── CV helpers ─────────────────────────────────────────── */

export function ShowInCvCheckbox({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-black/15 px-3 py-2 text-sm text-black/70">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="accent-violet-600" />
      <FileText className="h-4 w-4 text-black/45" aria-hidden="true" />
      Show in CV
    </label>
  )
}

/** One-click "in CV" switch for list rows. */
export function CvToggle({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      aria-label={`${checked ? 'Remove' : 'Add'} "${label}" ${checked ? 'from' : 'to'} the CV`}
      title={checked ? 'Shown in your CV, click to hide' : 'Hidden from your CV, click to show'}
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors active:scale-95 ${
        checked ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'border border-black/15 text-black/45 hover:text-black/70'
      }`}
    >
      {checked ? 'In CV' : 'Not in CV'}
    </button>
  )
}

export function AiButton({ onClick, busy, disabled, children, title, full = false }: { onClick: () => void; busy: boolean; disabled?: boolean; children: ReactNode; title?: string; full?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || disabled}
      title={title}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-800 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50 ${full ? 'w-full' : ''}`}
    >
      <Sparkles className={`h-3.5 w-3.5 ${busy ? 'animate-pulse' : ''}`} aria-hidden="true" />
      {children}
    </button>
  )
}

/** AI-written CV text for one project / experience, editable before saving. */
export function CvTextFields({
  withSummary = false,
  summary = '',
  bullets,
  onChange,
  onGenerate,
  generating,
  canGenerate,
  state,
}: {
  withSummary?: boolean
  summary?: string
  bullets: string
  onChange: (patch: { cv_summary?: string; cv_bullets?: string }) => void
  onGenerate: () => void
  generating: boolean
  canGenerate: boolean
  state: string
}) {
  return (
    <div className="space-y-2 rounded-lg border border-black/10 bg-[#fafafa] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-black/65">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" /> CV text
        </span>
        <AiButton onClick={onGenerate} busy={generating} disabled={!canGenerate}>
          {generating ? 'Writing…' : 'Write with AI'}
        </AiButton>
      </div>
      {withSummary && (
        <input type="text" value={summary} onChange={(event) => onChange({ cv_summary: event.target.value })} placeholder="One-line summary of what the project does" className="input-dark" aria-label="CV summary" />
      )}
      <textarea
        rows={4}
        value={bullets}
        onChange={(event) => onChange({ cv_bullets: event.target.value })}
        placeholder="CV bullet points, one per line. Empty = the CV uses the description."
        className="input-dark resize-y"
        aria-label="CV bullet points"
      />
      {state === 'edited' && <p className="text-[11px] text-black/50">Edited by hand: the bulk “Write CV text with AI” on the CV page will not overwrite it. The button above still can.</p>}
    </div>
  )
}

export function LanguagesEditor({ value, onChange }: { value: { name: string; level: string }[]; onChange: (value: { name: string; level: string }[]) => void }) {
  const rows = Array.isArray(value) ? value : []
  const update = (index: number, patch: Partial<{ name: string; level: string }>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  return (
    <div className="space-y-2">
      <span className="block text-xs font-medium text-black/60">Languages</span>
      {rows.map((row, index) => (
        <div key={index} className="flex gap-2">
          <input type="text" value={row.name || ''} onChange={(event) => update(index, { name: event.target.value })} placeholder="Language (e.g. English)" className="input-dark flex-1" aria-label={`Language ${index + 1}`} />
          <input type="text" value={row.level || ''} onChange={(event) => update(index, { level: event.target.value })} placeholder="Level (e.g. Professional)" className="input-dark flex-1" aria-label={`Language ${index + 1} level`} />
          <button type="button" onClick={() => onChange(rows.filter((_, i) => i !== index))} className="rounded-lg border border-red-500/25 px-3 text-red-600 hover:bg-red-50" aria-label={`Remove language ${index + 1}`}>
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, { name: '', level: '' }])} className="btn-secondary w-full text-xs">
        <Plus className="h-4 w-4" /> Add language
      </button>
    </div>
  )
}

/** Promise-based confirm that keeps the native dialog (simple, accessible). */
export const confirmDelete = (label: string) => window.confirm(`Delete ${label}? This cannot be undone.`)
