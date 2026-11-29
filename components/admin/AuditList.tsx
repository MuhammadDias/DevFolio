// components/admin/AuditList.tsx
export type AuditRow = { id: string; created_at: string; action: string; admin_email: string | null; target_email: string | null; target_username: string | null; details: Record<string, unknown> }

const LABELS: Record<string, string> = {
  set_plan: 'Changed plan',
  suspend: 'Suspended',
  unsuspend: 'Unsuspended',
  reset_ai_quota: 'Reset AI quota',
}

function describe(row: AuditRow) {
  const d = row.details || {}
  if (row.action === 'set_plan') return `→ ${String(d.plan ?? '')}${d.plan !== 'free' && d.months ? ` (${d.months} mo)` : ''}`
  if (row.action === 'suspend' && d.reason) return `“${String(d.reason)}”`
  if (row.action === 'reset_ai_quota') return `${String(d.removed ?? 0)} request(s) cleared`
  return ''
}

export default function AuditList({ rows }: { rows: AuditRow[] }) {
  if (!rows.length) return <p className="text-sm text-black/55">No admin actions yet.</p>
  return (
    <ul className="divide-y divide-black/5 text-sm">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-2.5">
          <span className="font-semibold text-black">{LABELS[row.action] ?? row.action}</span>
          <span className="text-black/70">{row.target_username ? `@${row.target_username}` : row.target_email ?? 'deleted user'}</span>
          <span className="text-black/55">{describe(row)}</span>
          <span className="ml-auto text-xs text-black/45">
            {row.admin_email ?? 'unknown'} · {new Date(row.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        </li>
      ))}
    </ul>
  )
}
