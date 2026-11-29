'use client'
// components/admin/AdminUserActions.tsx — plan / suspension / AI quota actions for one user.
// Every call goes to an admin-only database function that re-checks admin rights.
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from '@/lib/toast'
import { useSupabase } from '@/components/dashboard/useCvAi'

export type AdminUser = {
  id: string; email: string; username: string | null; full_name: string | null
  created_at: string; last_sign_in_at: string | null; plan_id: string; plan_until: string | null
  suspended_at: string | null; suspended_reason: string | null; is_admin: boolean
  projects: number; ai_this_month: number; total_count: number
}

export default function AdminUserActions({ user }: { user: AdminUser }) {
  const supabase = useSupabase()
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [plan, setPlan] = useState(user.plan_id === 'pro' ? 'pro' : 'free')
  const [months, setMonths] = useState(1)
  const label = user.username ? `@${user.username}` : user.email

  async function run(kind: string, fn: () => PromiseLike<{ error: { message: string } | null }>, done: string) {
    if (busy) return
    setBusy(kind)
    try {
      const { error } = await fn()
      if (error) throw error
      toast.success(done)
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Action failed')
    } finally {
      setBusy(null)
    }
  }

  const savePlan = () => {
    if (!window.confirm(plan === 'free' ? `Move ${label} to the Free plan?` : `Give ${label} Pro for ${months} month(s) from today?`)) return
    run('plan', () => supabase.rpc('admin_update_plan', { p_user_id: user.id, p_plan: plan, p_months: plan === 'free' ? null : months }), `${label} is now on ${plan === 'pro' ? `Pro for ${months} month(s)` : 'Free'}.`)
  }

  const toggleSuspend = () => {
    if (user.suspended_at) {
      if (!window.confirm(`Lift the suspension of ${label}? Their portfolio becomes public again.`)) return
      run('suspend', () => supabase.rpc('admin_set_suspended', { p_user_id: user.id, p_suspend: false, p_reason: null }), `${label} is active again.`)
      return
    }
    const reason = window.prompt(`Suspend ${label}? Their portfolio and CV disappear from public view and AI is blocked.\n\nReason (shown to the user):`, '')
    if (reason === null) return
    run('suspend', () => supabase.rpc('admin_set_suspended', { p_user_id: user.id, p_suspend: true, p_reason: reason }), `${label} is suspended.`)
  }

  const resetAi = () => {
    if (!window.confirm(`Reset this month's AI usage for ${label}?`)) return
    run('ai', () => supabase.rpc('admin_reset_ai_quota', { p_user_id: user.id }), `AI quota reset for ${label}.`)
  }

  return (
    <div className="flex flex-shrink-0 flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="input-dark w-auto py-1.5" aria-label={`Plan for ${label}`}>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </select>
        {plan === 'pro' && (
          <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="input-dark w-auto py-1.5" aria-label="Months">
            {[1, 3, 6, 12, 24].map((m) => <option key={m} value={m}>{m} mo</option>)}
          </select>
        )}
        <button type="button" onClick={savePlan} disabled={Boolean(busy)} className="btn-primary px-4 py-1.5 text-xs">
          {busy === 'plan' ? 'Saving…' : 'Set plan'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={resetAi} disabled={Boolean(busy) || Number(user.ai_this_month) === 0} className="btn-secondary px-3 py-1.5 text-xs">
          {busy === 'ai' ? 'Resetting…' : 'Reset AI quota'}
        </button>
        {!user.is_admin && (
          <button
            type="button"
            onClick={toggleSuspend}
            disabled={Boolean(busy)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${user.suspended_at ? 'border border-emerald-600 text-emerald-700 hover:bg-emerald-50' : 'border border-red-400 text-red-700 hover:bg-red-50'}`}
          >
            {busy === 'suspend' ? 'Saving…' : user.suspended_at ? 'Unsuspend' : 'Suspend'}
          </button>
        )}
      </div>
    </div>
  )
}
