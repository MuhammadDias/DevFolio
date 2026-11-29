'use client'
// components/dashboard/ProjectsClient.tsx
import { useMemo, useState } from 'react'
import toast from '@/lib/toast'
import { FolderOpen, Sparkles } from 'lucide-react'
import type { PortfolioItem } from '@/lib/types'
import { blankToNull, hasCategory, isGithubRepoUrl, splitCategories, uniqueCategories } from '@/lib/categories'
import { uploadImage } from '@/lib/upload'
import { firstUnsafeUrl, safeHref, safeImageSrc } from '@/lib/safeUrl'
import { aiRecord, cvTextState, linesToBullets, projectRequest, toBulletList } from '@/lib/cv/cvAi'
import { MAX_CV_TITLE_LENGTH } from '@/lib/cv/cvModel'
import {
  AiButton, CategoryInput, confirmDelete, CvTextFields, CvToggle, EmptyState, Field, FormActions, ImagePicker, Modal, RowActions, ShowInCvCheckbox,
} from './fields'
import { generateDescription, useCvAi } from './useCvAi'
import LimitNotice, { atLimit } from './LimitNotice'

interface Props {
  initialProjects: PortfolioItem[]
  userId: string
  /** Plan limit (null = unlimited). The database enforces it as well. */
  projectLimit?: number | null
}

const EMPTY_FORM = {
  title: '', category: '', description: '', image_url: '', project_url: '', github_url: '',
  tech_stack: '', order_index: 0, is_featured: false,
  show_in_cv: true, cv_title: '', role: '', role_notes: '', cv_summary: '', cv_bullets: '',
  cv_ai: null as PortfolioItem['cv_ai'],
}
type Form = typeof EMPTY_FORM

const toForm = (p: PortfolioItem): Form => ({
  title: p.title, category: p.category ?? '', description: p.description ?? '',
  image_url: p.image_url ?? '', project_url: p.project_url ?? '', github_url: p.github_url ?? '',
  tech_stack: (p.tech_stack ?? []).join(', '), order_index: p.order_index ?? 0, is_featured: p.is_featured,
  show_in_cv: p.show_in_cv !== false, cv_title: p.cv_title ?? '', role: p.role ?? '', role_notes: p.role_notes ?? '',
  cv_summary: p.cv_summary ?? '', cv_bullets: toBulletList(p.cv_bullets).join('\n'), cv_ai: p.cv_ai ?? null,
})

const splitList = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean)

export default function ProjectsClient({ initialProjects, userId, projectLimit = null }: Props) {
  const { busy: cvAiBusy, run: runCvAi, supabase } = useCvAi(userId)
  const [projects, setProjects] = useState(initialProjects)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PortfolioItem | null>(null)
  const [form, setForm] = useState<Form>(EMPTY_FORM)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [describing, setDescribing] = useState(false)
  const [filter, setFilter] = useState('')

  const categoryOptions = useMemo(() => uniqueCategories(projects), [projects])
  const visible = projects.filter((p) => hasCategory(p, filter))
  const patch = (values: Partial<Form>) => setForm((prev) => ({ ...prev, ...values }))

  function openAdd() {
    setEditing(null); setForm(EMPTY_FORM); setImageFile(null); setShowForm(true)
  }
  function openEdit(p: PortfolioItem) {
    setEditing(p); setForm(toForm(p)); setImageFile(null); setShowForm(true)
  }
  const close = () => setShowForm(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    patch({ [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : type === 'number' ? Number(value) : value } as Partial<Form>)
  }

  async function handleDescribe() {
    if (!isGithubRepoUrl(form.github_url)) {
      toast.error('Enter a GitHub repository URL first (https://github.com/owner/repo).')
      return
    }
    setDescribing(true)
    try {
      patch({ description: await generateDescription(form.github_url) })
      toast.success('Description generated. Review it, then save.')
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setDescribing(false)
    }
  }

  const writeCvText = () =>
    runCvAi(
      'project',
      (context) => projectRequest({ ...form, tags: splitList(form.tech_stack) }, context),
      (result, request) => patch({ cv_summary: result.summary, cv_bullets: result.bullets.join('\n'), cv_ai: aiRecord(request, result) })
    )

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    const urlError = firstUnsafeUrl({ 'Live URL': form.project_url, 'GitHub URL': form.github_url, 'Image': form.image_url })
    if (urlError) return toast.error(urlError)
    setSaving(true)
    try {
      let imageUrl = form.image_url
      if (imageFile) {
        toast.loading('Uploading image…', { id: 'upload' })
        imageUrl = await uploadImage(supabase, userId, imageFile, 'projects')
        toast.dismiss('upload')
      }
      const payload = {
        ...blankToNull({
          title: form.title.trim(), category: form.category, description: form.description.trim(),
          image_url: safeImageSrc(imageUrl) ?? '', project_url: safeHref(form.project_url) ?? '', github_url: safeHref(form.github_url) ?? '',
          cv_title: form.cv_title.trim(), role: form.role.trim(), role_notes: form.role_notes.trim(), cv_summary: form.cv_summary.trim(),
        }),
        user_id: userId,
        tech_stack: splitList(form.tech_stack),
        order_index: Number(form.order_index) || 0,
        is_featured: form.is_featured,
        show_in_cv: form.show_in_cv,
        cv_bullets: linesToBullets(form.cv_bullets),
        cv_ai: form.cv_ai,
      }
      if (editing) {
        const { data, error } = await supabase.from('portfolio_items').update(payload).eq('id', editing.id).select().single()
        if (error) throw error
        setProjects((prev) => prev.map((p) => (p.id === editing.id ? data : p)))
        toast.success('Project updated')
      } else {
        const { data, error } = await supabase.from('portfolio_items').insert(payload).select().single()
        if (error) throw error
        setProjects((prev) => [...prev, data])
        toast.success('Project added')
      }
      setShowForm(false)
    } catch (error: any) {
      toast.dismiss('upload')
      toast.error(error.message || 'Failed to save project')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(p: PortfolioItem) {
    if (!confirmDelete(`"${p.title}"`)) return
    const { error } = await supabase.from('portfolio_items').delete().eq('id', p.id)
    if (error) return toast.error(error.message)
    setProjects((prev) => prev.filter((item) => item.id !== p.id))
    toast.success('Project deleted')
  }

  async function toggleCv(p: PortfolioItem) {
    const next = p.show_in_cv === false
    setProjects((prev) => prev.map((item) => (item.id === p.id ? { ...item, show_in_cv: next } : item)))
    const { error } = await supabase.from('portfolio_items').update({ show_in_cv: next }).eq('id', p.id)
    if (error) {
      setProjects((prev) => prev.map((item) => (item.id === p.id ? { ...item, show_in_cv: !next } : item)))
      toast.error(error.message)
    }
  }

  const cvTitleLength = (form.cv_title || form.title).trim().length

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button onClick={openAdd} className="btn-primary" disabled={atLimit(projects.length, projectLimit)}>+ Add Project</button>
        <LimitNotice used={projects.length} limit={projectLimit} noun="projects" />
        {categoryOptions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 sm:ml-auto" role="tablist" aria-label="Filter by category">
            {['', ...categoryOptions].map((category) => (
              <button
                key={category || 'all'}
                role="tab"
                aria-selected={filter === category}
                onClick={() => setFilter(category)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${filter === category ? 'bg-black text-white' : 'border border-black/15 bg-white text-black/60 hover:text-black'}`}
              >
                {category || 'All'}
              </button>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit Project' : 'Add Project'} onClose={close} wide>
          <form onSubmit={handleSave} className="space-y-3">
            <Field label="Title *">
              <input name="title" value={form.title} onChange={handleChange} className="input-dark" required />
            </Field>
            <Field label="Categories">
              <CategoryInput value={form.category} onChange={(category) => patch({ category })} options={categoryOptions} placeholder="e.g. Web App, press Enter" />
            </Field>
            <Field label="GitHub URL">
              <input name="github_url" type="url" value={form.github_url} onChange={handleChange} className="input-dark" placeholder="https://github.com/owner/repo" />
            </Field>
            <div className="space-y-1.5">
              <div className="flex items-end justify-between gap-2">
                <span className="text-xs font-medium text-black/60">Description</span>
                <AiButton onClick={handleDescribe} busy={describing} disabled={!isGithubRepoUrl(form.github_url)} title={isGithubRepoUrl(form.github_url) ? 'Write from the repository README' : 'Add a GitHub repository URL first'}>
                  {describing ? 'Generating…' : 'Generate from GitHub'}
                </AiButton>
              </div>
              <textarea name="description" value={form.description} onChange={handleChange} className="input-dark resize-y" rows={4} aria-label="Description" />
            </div>
            <ImagePicker label="Thumbnail" file={imageFile} currentUrl={safeImageSrc(form.image_url)} onChange={setImageFile} onClear={() => patch({ image_url: '' })} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Live URL">
                <input name="project_url" type="url" value={form.project_url} onChange={handleChange} className="input-dark" placeholder="https://…" />
              </Field>
              <Field label="Tech Stack (comma separated)">
                <input name="tech_stack" value={form.tech_stack} onChange={handleChange} className="input-dark" placeholder="React, TypeScript, Tailwind" />
              </Field>
            </div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="Order">
                  <input name="order_index" type="number" value={form.order_index} onChange={handleChange} className="input-dark" />
                </Field>
              </div>
              <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-sm text-black/65">
                <input type="checkbox" name="is_featured" checked={form.is_featured} onChange={handleChange} className="accent-violet-600" />
                Featured
              </label>
            </div>

            <ShowInCvCheckbox checked={form.show_in_cv} onChange={(show_in_cv) => patch({ show_in_cv })} />
            {form.show_in_cv && (
              <div className="space-y-3 border-l-2 border-violet-200 pl-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label={`Short CV title (${cvTitleLength}/${MAX_CV_TITLE_LENGTH})`} hint={cvTitleLength > MAX_CV_TITLE_LENGTH ? <span className="text-amber-700">Long for a CV, add a shorter title.</span> : 'Empty = project title'}>
                    <input name="cv_title" value={form.cv_title} onChange={handleChange} className="input-dark" />
                  </Field>
                  <Field label="Your role">
                    <input name="role" value={form.role} onChange={handleChange} className="input-dark" placeholder="e.g. Frontend Developer" />
                  </Field>
                </div>
                <Field label="What did you do in this project?" hint="Helps the AI write accurate CV text.">
                  <textarea name="role_notes" value={form.role_notes} onChange={handleChange} rows={3} className="input-dark resize-y" placeholder="e.g. Built the REST API and database schema, designed the dashboard UI" />
                </Field>
                <CvTextFields
                  withSummary
                  summary={form.cv_summary}
                  bullets={form.cv_bullets}
                  onChange={patch}
                  onGenerate={writeCvText}
                  generating={cvAiBusy === 'project'}
                  canGenerate={Boolean(form.title.trim() || form.description.trim())}
                  state={cvTextState({ cv_bullets: linesToBullets(form.cv_bullets), cv_summary: form.cv_summary, cv_ai: form.cv_ai })}
                />
              </div>
            )}
            <FormActions saving={saving} onCancel={close} />
          </form>
        </Modal>
      )}

      {projects.length === 0 ? (
        <EmptyState icon={<FolderOpen className="h-10 w-10" />} title="No projects yet" text="Add your first project to showcase your work" />
      ) : (
        <div className="space-y-3">
          {visible.map((p) => (
            <div key={p.id} className="card-dark flex items-start gap-4">
              <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/10">
                {safeImageSrc(p.image_url) ? <img src={safeImageSrc(p.image_url)!} alt="" className="h-full w-full object-cover" /> : <FolderOpen className="h-6 w-6 text-black/40" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-black">
                      {p.title} {p.is_featured && <span className="badge ml-1 align-middle">Featured</span>}
                    </h3>
                    {p.description && <p className="mt-0.5 line-clamp-1 text-sm text-black/55">{p.description}</p>}
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-1.5">
                    <CvToggle checked={p.show_in_cv !== false} onToggle={() => toggleCv(p)} label={p.title} />
                    <RowActions onEdit={() => openEdit(p)} onDelete={() => handleDelete(p)} label={p.title} />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {splitCategories(p.category).map((c) => (
                    <span key={c} className="rounded-full bg-black px-2 py-0.5 text-[11px] font-semibold text-white">{c}</span>
                  ))}
                  {(p.tech_stack ?? []).map((t) => <span key={t} className="badge text-xs">{t}</span>)}
                  {toBulletList(p.cv_bullets).length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-700" title="Has CV text">
                      <Sparkles className="h-3 w-3" /> CV text
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {visible.length === 0 && <p className="text-sm text-black/55">No projects in “{filter}”.</p>}
        </div>
      )}
    </div>
  )
}
