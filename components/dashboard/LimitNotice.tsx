// components/dashboard/LimitNotice.tsx — "4 / 6 projects" with an upgrade link at the limit.
import Link from 'next/link'

export const atLimit = (used: number, limit: number | null | undefined) => limit != null && used >= limit

export default function LimitNotice({ used, limit, noun }: { used: number; limit: number | null | undefined; noun: string }) {
  if (limit == null) return null
  const full = used >= limit
  return (
    <span className={`inline-flex items-center gap-2 text-xs ${full ? 'text-red-700' : 'text-black/55'}`}>
      <span className="tabular-nums">{used} / {limit} {noun}</span>
      {full && (
        <Link href="/dashboard/billing" className="rounded-full bg-violet-600 px-2.5 py-1 font-semibold text-white hover:bg-violet-700">
          Upgrade for more
        </Link>
      )}
    </span>
  )
}
