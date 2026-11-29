'use client'
// app/auth/forgot-password/page.tsx — sends a password reset link by email.
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { showToast } from '@/components/ui/toast'

export default function ForgotPasswordPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent('/auth/reset-password')}`,
      })
      // Rate limits are worth reporting; "user not found" is never shown (no account enumeration).
      if (error && /rate limit|too many/i.test(error.message)) throw error
      setSent(true)
    } catch (err: any) {
      showToast({ title: 'Gagal mengirim', message: err.message ?? 'Coba lagi beberapa saat lagi.', variant: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#dedede] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-black tracking-tight">dev<span className="text-violet-700">folio</span></Link>
          <p className="text-black/60 text-sm mt-2">Reset your password</p>
        </div>
        <div className="card-dark">
          {sent ? (
            <div className="space-y-3 text-center">
              <h1 className="text-xl font-bold">Cek email kamu</h1>
              <p className="text-sm text-black/65">
                Kalau <strong className="text-black">{email}</strong> terdaftar, kami sudah mengirim link untuk membuat password baru.
                Link berlaku sebentar, jadi segera buka. Cek juga folder spam.
              </p>
              <button type="button" onClick={() => setSent(false)} className="btn-secondary w-full">Kirim ulang</button>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-bold mb-2">Lupa password?</h1>
              <p className="mb-6 text-sm text-black/60">Masukkan email akunmu. Kami akan mengirim link untuk membuat password baru.</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-black/65 mb-1.5" htmlFor="email">Email</label>
                  <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-dark" placeholder="you@example.com" autoComplete="email" required />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Mengirim…' : 'Kirim link reset'}</button>
              </form>
            </>
          )}
          <div className="mt-4 text-center text-sm text-black/60">
            Ingat password?{' '}
            <Link href="/auth/login" className="text-violet-700 font-semibold hover:underline">Kembali ke login</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
