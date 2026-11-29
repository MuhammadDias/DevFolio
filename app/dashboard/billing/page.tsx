// app/dashboard/billing/page.tsx — current plan, usage and upgrade options.
import { createClient } from '@/lib/supabase/server'
import PlanCards, { type PlanCta } from '@/components/pricing/PlanCards'
import { getPlan, UPGRADE_URL, type PlanStatus } from '@/lib/plans'
import { safeHref } from '@/lib/safeUrl'

export const metadata = { title: 'Plan & Billing — Dashboard' }

function Meter({ label, used, limit, unit = '' }: { label: string; used: number; limit: number | null; unit?: string }) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0
  const full = limit !== null && used >= limit
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="text-black/70">{label}</span>
        <span className={`font-semibold tabular-nums ${full ? 'text-red-700' : 'text-black'}`}>
          {used}{unit} / {limit === null ? 'Unlimited' : `${limit}${unit}`}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/10" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit ?? used} aria-valuenow={used}>
        <div className={`h-full rounded-full ${full ? 'bg-red-600' : pct >= 80 ? 'bg-amber-500' : 'bg-violet-600'}`} style={{ width: `${limit === null ? 8 : pct}%` }} />
      </div>
    </div>
  )
}

export default async function BillingPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('my_plan_status')
  const status = (error ? null : data) as PlanStatus | null
  const plan = status?.plan ?? null
  const planInfo = getPlan(plan?.id)
  const usage = status?.usage ?? { projects: 0, cv_variants: 0, ai_this_month: 0, storage_bytes: 0 }
  const storageMb = Math.round((usage.storage_bytes / (1024 * 1024)) * 10) / 10
  const upgradeHref = safeHref(UPGRADE_URL)

  const ctas: Record<'free' | 'pro', PlanCta> = {
    free: { label: planInfo.id === 'free' ? 'Current plan' : 'Included', disabled: true },
    pro: planInfo.id === 'pro'
      ? { label: 'Current plan', disabled: true }
      : upgradeHref
        ? { label: 'Upgrade to Pro', href: upgradeHref, external: true }
        : { label: 'Online payment coming soon', disabled: true },
  }

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-black">Plan &amp; Billing</h1>
        <p className="mt-1 text-sm text-black/60">Your current plan and how much of it you use</p>
      </div>

      {!status && (
        <p className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Plan information is not available yet. The site admin needs to run database migration 005.
        </p>
      )}

      <div className="card-dark mb-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-black/50">Current plan</p>
            <p className="text-2xl font-black">{planInfo.name}</p>
            {status?.current_period_end && (
              <p className="text-sm text-black/60">
                Active until {new Date(status.current_period_end).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
          {planInfo.id === 'free' && <span className="badge">Upgrade for unlimited projects, more AI and no branding</span>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Meter label="Projects" used={usage.projects} limit={plan?.max_projects ?? planInfo.limits.projects} />
          <Meter label="CV variants" used={usage.cv_variants} limit={plan?.max_cv_variants ?? planInfo.limits.cvVariants} />
          <Meter label="AI requests this month" used={usage.ai_this_month} limit={plan?.ai_per_month ?? planInfo.limits.aiPerMonth} />
          <Meter label="Image storage" used={storageMb} limit={plan?.storage_mb ?? planInfo.limits.storageMb} unit=" MB" />
        </div>
        <p className="mt-4 text-xs text-black/50">AI requests reset on the 1st of every month.</p>
      </div>

      <PlanCards currentPlan={planInfo.id} ctas={ctas} />

      {!upgradeHref && planInfo.id === 'free' && (
        <p className="mt-6 text-center text-sm text-black/55">Want Pro now? Contact the DevFolio admin to activate it manually.</p>
      )}
    </div>
  )
}
