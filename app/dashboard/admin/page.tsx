// app/dashboard/admin/page.tsx — key numbers and recent admin actions.
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import AuditList, { type AuditRow } from '@/components/admin/AuditList'

type Stats = {
  users_total: number; users_7d: number; users_30d: number; active_30d: number
  pro_active: number; pro_expiring_14d: number; suspended: number; projects_total: number; ai_this_month: number
}

export default async function AdminOverviewPage() {
  const supabase = await createClient()
  const [{ data: stats, error }, { data: audit }] = await Promise.all([
    supabase.rpc('admin_stats'),
    supabase.rpc('admin_list_audit', { p_limit: 15 }),
  ])
  const s = (error ? null : stats) as Stats | null
  if (!s) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Could not load statistics: {error?.message}</p>

  const conversion = s.users_total ? Math.round((s.pro_active / s.users_total) * 1000) / 10 : 0
  const cards: { label: string; value: string | number; hint?: string; href?: string; tone?: 'warn' }[] = [
    { label: 'Total users', value: s.users_total, hint: `+${s.users_7d} this week · +${s.users_30d} in 30 days`, href: '/dashboard/admin/users' },
    { label: 'Active (30 days)', value: s.active_30d, hint: 'signed in during the last 30 days' },
    { label: 'Pro users', value: s.pro_active, hint: `${conversion}% of all users`, href: '/dashboard/admin/users?plan=pro' },
    { label: 'Pro expiring ≤ 14 days', value: s.pro_expiring_14d, hint: 'remind them to renew', tone: s.pro_expiring_14d ? 'warn' : undefined },
    { label: 'Suspended', value: s.suspended, href: '/dashboard/admin/users?status=suspended', tone: s.suspended ? 'warn' : undefined },
    { label: 'Projects', value: s.projects_total },
    { label: 'AI requests this month', value: s.ai_this_month, hint: 'all users, since the 1st' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => {
          const body = (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-black/50">{card.label}</p>
              <p className={`mt-1 text-3xl font-black tabular-nums ${card.tone === 'warn' ? 'text-amber-700' : 'text-black'}`}>{card.value}</p>
              {card.hint && <p className="mt-1 text-xs text-black/50">{card.hint}</p>}
            </>
          )
          return card.href ? (
            <Link key={card.label} href={card.href} className="card-dark transition hover:border-violet-400">{body}</Link>
          ) : (
            <div key={card.label} className="card-dark">{body}</div>
          )
        })}
      </div>

      <section className="card-dark">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-black">Recent admin actions</h2>
          <Link href="/dashboard/admin/users" className="text-sm font-semibold text-violet-700 hover:underline">Manage users →</Link>
        </div>
        <AuditList rows={(audit as AuditRow[] | null) ?? []} />
      </section>
    </div>
  )
}
