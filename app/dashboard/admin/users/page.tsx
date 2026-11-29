// app/dashboard/admin/users/page.tsx — search, filter and manage users.
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import AdminUserActions, { type AdminUser } from '@/components/admin/AdminUserActions'

const PAGE_SIZE = 25

interface Props {
  searchParams: Promise<{ q?: string; plan?: string; status?: string; page?: string }>
}

const fmtDate = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

export default async function AdminUsersPage({ searchParams }: Props) {
  const params = await searchParams
  const q = (params.q ?? '').slice(0, 100)
  const plan = params.plan === 'pro' || params.plan === 'free' ? params.plan : ''
  const status = params.status === 'suspended' || params.status === 'active' ? params.status : ''
  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1)

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('admin_list_users', {
    p_search: q || null,
    p_plan: plan || null,
    p_status: status || null,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  })
  const users = (data as AdminUser[] | null) ?? []
  const total = users.length ? Number(users[0].total_count) : 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const link = (next: Record<string, string | number>) => {
    const sp = new URLSearchParams()
    const merged = { q, plan, status, page: 1, ...next }
    Object.entries(merged).forEach(([key, value]) => { if (value && !(key === 'page' && value === 1)) sp.set(key, String(value)) })
    const qs = sp.toString()
    return `/dashboard/admin/users${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="space-y-4">
      <form method="get" className="card-dark flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="mb-1 block text-xs font-medium text-black/60">Search</span>
          <input name="q" defaultValue={q} placeholder="Email, username or name" className="input-dark" />
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-black/60">Plan</span>
          <select name="plan" defaultValue={plan} className="input-dark">
            <option value="">All plans</option>
            <option value="free">Free</option>
            <option value="pro">Pro</option>
          </select>
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-black/60">Status</span>
          <select name="status" defaultValue={status} className="input-dark">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
        <button type="submit" className="btn-primary">Filter</button>
      </form>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Could not load users: {error.message}</p>}

      <p className="text-sm text-black/55">{total} user{total === 1 ? '' : 's'}{q || plan || status ? ' match your filters' : ''}</p>

      <ul className="space-y-3">
        {users.map((user) => (
          <li key={user.id} className={`card-dark ${user.suspended_at ? 'border-red-300 bg-red-50/40' : ''}`}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-black">{user.full_name || user.username || user.email}</span>
                  {user.username && (
                    <a href={`/${user.username}`} target="_blank" rel="noopener noreferrer" className="text-sm text-violet-700 hover:underline">@{user.username}</a>
                  )}
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${user.plan_id === 'pro' ? 'bg-violet-600 text-white' : 'bg-black/10 text-black/60'}`}>{user.plan_id}</span>
                  {user.is_admin && <span className="rounded-full bg-black px-2 py-0.5 text-[10px] font-bold uppercase text-white">admin</span>}
                  {user.suspended_at && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">suspended</span>}
                </div>
                <p className="mt-0.5 truncate text-sm text-black/60">{user.email}</p>
                <p className="mt-1 text-xs text-black/50">
                  Joined {fmtDate(user.created_at)} · Last sign-in {fmtDate(user.last_sign_in_at)} · {user.projects} project{Number(user.projects) === 1 ? '' : 's'} · AI {user.ai_this_month} this month
                  {user.plan_id === 'pro' && ` · Pro until ${user.plan_until ? fmtDate(user.plan_until) : 'no end date'}`}
                </p>
                {user.suspended_at && (
                  <p className="mt-1 text-xs text-red-800">Suspended {fmtDate(user.suspended_at)}{user.suspended_reason ? `: ${user.suspended_reason}` : ''}</p>
                )}
              </div>
              <AdminUserActions user={user} />
            </div>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 ? <Link href={link({ page: page - 1 })} className="btn-secondary px-4 py-1.5">← Prev</Link> : <span />}
          <span className="text-black/60">Page {page} of {pages}</span>
          {page < pages ? <Link href={link({ page: page + 1 })} className="btn-secondary px-4 py-1.5">Next →</Link> : <span />}
        </nav>
      )}
    </div>
  )
}
