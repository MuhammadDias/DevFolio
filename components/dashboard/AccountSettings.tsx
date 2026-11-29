'use client'
// components/dashboard/AccountSettings.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Download, KeyRound, Trash2, User } from 'lucide-react'
import toast from '@/lib/toast'
import { IMAGE_BUCKET } from '@/lib/upload'
import { Field } from './fields'
import { useSupabase } from './useCvAi'

interface Props {
  userId: string
  email: string
  username: string
  hasPassword: boolean
  providers: string[]
}

/** Tables with the user's own data (all readable by the owner under RLS). */
const EXPORT_TABLES: [string, string][] = [
  ['profiles', 'id'],
  ['portfolio_items', 'user_id'],
  ['experiences', 'user_id'],
  ['skills', 'user_id'],
  ['education', 'user_id'],
  ['certifications', 'user_id'],
  ['cv_profiles', 'user_id'],
  ['cv_private', 'user_id'],
  ['cv_variants', 'user_id'],
  ['subscriptions', 'user_id'],
  ['ai_usage', 'user_id'],
]

export default function AccountSettings({ userId, email, username, hasPassword, providers }: Props) {
  const supabase = useSupabase()
  const router = useRouter()
  const [pw, setPw] = useState({ password: '', confirm: '' })
  const [savingPw, setSavingPw] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    if (savingPw) return
    if (pw.password.length < 8) return toast.error('Password minimal 8 karakter.')
    if (pw.password !== pw.confirm) return toast.error('Konfirmasi password tidak sama.')
    setSavingPw(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: pw.password })
      if (error) throw error
      setPw({ password: '', confirm: '' })
      toast.success('Password berhasil diganti.')
    } catch (error: any) {
      toast.error(error.message || 'Gagal mengganti password.')
    } finally {
      setSavingPw(false)
    }
  }

  async function exportData() {
    if (exporting) return
    setExporting(true)
    try {
      const data: Record<string, unknown> = { exported_at: new Date().toISOString(), account: { id: userId, email, username } }
      for (const [table, column] of EXPORT_TABLES) {
        const { data: rows, error } = await supabase.from(table).select('*').eq(column, userId)
        data[table] = error ? { error: 'not available' } : rows
      }
      const files: string[] = []
      for (const folder of ['avatars', 'projects']) {
        const { data: list } = await supabase.storage.from(IMAGE_BUCKET).list(`${userId}/${folder}`, { limit: 1000 })
        for (const item of list ?? []) files.push(supabase.storage.from(IMAGE_BUCKET).getPublicUrl(`${userId}/${folder}/${item.name}`).data.publicUrl)
      }
      data.files = files
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `devfolio-${username || 'data'}-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      toast.success('Data kamu sudah diunduh.')
    } catch (error: any) {
      toast.error(error.message || 'Gagal mengekspor data.')
    } finally {
      setExporting(false)
    }
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault()
    if (deleting || confirmText !== username) return
    setDeleting(true)
    try {
      // 1. Uploaded images (files are not removed by the database cascade).
      for (const folder of ['avatars', 'projects']) {
        const { data: list } = await supabase.storage.from(IMAGE_BUCKET).list(`${userId}/${folder}`, { limit: 1000 })
        const paths = (list ?? []).map((item) => `${userId}/${folder}/${item.name}`)
        if (paths.length) await supabase.storage.from(IMAGE_BUCKET).remove(paths)
      }
      // 2. The account and all its rows.
      const { error } = await supabase.rpc('delete_my_account')
      if (error) throw error
      await supabase.auth.signOut()
      toast.success('Akunmu sudah dihapus.')
      router.push('/')
      router.refresh()
    } catch (error: any) {
      toast.error(/does not exist|schema cache/i.test(error.message || '') ? 'Penghapusan akun belum aktif (migration 006 belum dijalankan).' : error.message || 'Gagal menghapus akun.')
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="card-dark">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-black"><User className="h-4 w-4 text-violet-700" /> Account</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-black/50">Email</dt><dd className="font-medium text-black">{email}</dd></div>
          <div><dt className="text-xs text-black/50">Username</dt><dd className="font-medium text-black">@{username}</dd></div>
          <div><dt className="text-xs text-black/50">Sign-in method</dt><dd className="font-medium capitalize text-black">{providers.join(', ') || 'email'}</dd></div>
        </dl>
      </section>

      <section className="card-dark">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-black"><KeyRound className="h-4 w-4 text-violet-700" /> {hasPassword ? 'Change password' : 'Set a password'}</h2>
        <p className="mb-4 text-xs text-black/55">
          {hasPassword ? 'Use at least 8 characters.' : 'You signed in with Google/Facebook. Setting a password also lets you sign in with your email.'}
        </p>
        <form onSubmit={changePassword} className="grid gap-3 sm:grid-cols-2">
          <Field label="New password">
            <input type="password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} className="input-dark" autoComplete="new-password" minLength={8} required />
          </Field>
          <Field label="Repeat new password">
            <input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="input-dark" autoComplete="new-password" required />
          </Field>
          <div className="sm:col-span-2">
            <button type="submit" disabled={savingPw} className="btn-primary">{savingPw ? 'Saving…' : 'Save password'}</button>
          </div>
        </form>
      </section>

      <section className="card-dark">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-black"><Download className="h-4 w-4 text-violet-700" /> Export your data</h2>
        <p className="mb-4 text-xs text-black/55">Download everything stored for your account (profile, projects, experience, CV, plan and AI usage) as a JSON file, including links to your uploaded images.</p>
        <button type="button" onClick={exportData} disabled={exporting} className="btn-secondary">{exporting ? 'Preparing…' : 'Download my data'}</button>
      </section>

      <section className="rounded-xl border border-red-300 bg-red-50/60 p-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-red-800"><Trash2 className="h-4 w-4" /> Delete account</h2>
        <p className="mb-4 text-sm text-red-900/80">
          This permanently deletes your account, your public portfolio and CV, all projects, experience, uploaded images and your plan. It cannot be undone. Consider exporting your data first.
        </p>
        <form onSubmit={deleteAccount} className="space-y-3">
          <Field label={`Type your username (${username}) to confirm`}>
            <input value={confirmText} onChange={(e) => setConfirmText(e.target.value.trim())} className="input-dark" autoComplete="off" aria-label="Confirm username" />
          </Field>
          <button type="submit" disabled={deleting || confirmText !== username || !username} className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">
            {deleting ? 'Deleting…' : 'Delete my account permanently'}
          </button>
        </form>
      </section>
    </div>
  )
}
