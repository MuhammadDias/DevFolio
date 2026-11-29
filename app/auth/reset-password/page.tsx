'use client'
// app/auth/reset-password/page.tsx — set a new password after following the email link.
// /auth/callback has already exchanged the link's code for a session.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { showToast } from '@/components/ui/toast'

export default function ResetPasswordPage() {
  const supabase = createClient()
  const router = useRouter()
  const [ready, setReady] = useState<'checking' | 'ok' | 'invalid'>('checking')
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setReady(data.user ? 'ok' : 'invalid'))
  }, [supabase])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    if (form.password.length < 8) {
      showToast({ title: 'Password terlalu pendek', message: 'Gunakan minimal 8 karakter.', variant: 'error' })
      return
    }
    if (form.password !== form.confirm) {
      showToast({ title: 'Tidak cocok', message: 'Konfirmasi password tidak sama.', variant: 'error' })
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: form.password })
      if (error) throw error
      showToast({ title: 'Password diperbarui', message: 'Kamu sudah bisa memakai password baru.', variant: 'success' })
      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      showToast({ title: 'Gagal', message: err.message ?? 'Tidak bisa mengubah password.', variant: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#dedede] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-black tracking-tight">dev<span className="text-violet-700">folio</span></Link>
          <p className="text-black/60 text-sm mt-2">Buat password baru</p>
        </div>
        <div className="card-dark">
          {ready === 'checking' && <p className="text-center text-sm text-black/60">Memeriksa link…</p>}
          {ready === 'invalid' && (
            <div className="space-y-3 text-center">
              <h1 className="text-xl font-bold">Link tidak valid</h1>
              <p className="text-sm text-black/65">Link reset password sudah kedaluwarsa atau sudah dipakai. Minta link baru.</p>
              <Link href="/auth/forgot-password" className="btn-primary w-full">Minta link baru</Link>
            </div>
          )}
          {ready === 'ok' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h1 className="text-xl font-bold">Password baru</h1>
              <div>
                <label className="block text-sm font-medium text-black/65 mb-1.5" htmlFor="password">Password baru</label>
                <input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-dark" placeholder="Min. 8 karakter" autoComplete="new-password" minLength={8} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-black/65 mb-1.5" htmlFor="confirm">Ulangi password</label>
                <input id="confirm" type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className="input-dark" autoComplete="new-password" required />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Menyimpan…' : 'Simpan password'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
