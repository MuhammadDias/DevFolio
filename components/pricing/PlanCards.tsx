'use client'
// components/pricing/PlanCards.tsx — Free / Pro cards with a monthly / yearly switch.
// Used on the landing page and on the dashboard billing page.
import { useState } from 'react'
import Link from 'next/link'
import { Check, Clock, Sparkles } from 'lucide-react'
import { formatIdr, PLANS, type PlanId } from '@/lib/plans'

interface Props {
  /** Highlights the user's plan (billing page). */
  currentPlan?: PlanId
  /** CTA for each plan: a link or a disabled label (plain data, so server pages can pass it). */
  ctas: Record<PlanId, PlanCta>
}

export type PlanCta = { label: string; href?: string; external?: boolean; disabled?: boolean }

export default function PlanCards({ currentPlan, ctas }: Props) {
  const [yearly, setYearly] = useState(false)

  return (
    <div>
      <div className="mb-8 flex justify-center">
        <div className="inline-flex rounded-full border border-black/10 bg-white p-1 text-sm font-semibold" role="radiogroup" aria-label="Billing period">
          {[
            { value: false, label: 'Monthly' },
            { value: true, label: 'Yearly' },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={yearly === option.value}
              onClick={() => setYearly(option.value)}
              className={`rounded-full px-5 py-2 transition ${yearly === option.value ? 'bg-black text-white' : 'text-black/60 hover:text-black'}`}
            >
              {option.label}
              {option.value && <span className={`ml-1.5 text-xs ${yearly ? 'text-violet-300' : 'text-violet-700'}`}>save ~28%</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
        {PLANS.map((plan) => {
          const pro = plan.id === 'pro'
          const price = yearly ? plan.priceYearly : plan.priceMonthly
          const action = ctas[plan.id]
          const isCurrent = currentPlan === plan.id
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-3xl border p-7 ${
                pro ? 'border-violet-400 bg-white shadow-[0_24px_60px_-20px_rgba(124,58,237,0.45)]' : 'border-black/10 bg-[#f6f6f6]'
              }`}
            >
              {pro && (
                <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  <Sparkles className="h-3 w-3" /> Most popular
                </span>
              )}
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-bold">{plan.name}</h3>
                {isCurrent && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Your plan</span>}
              </div>
              <p className="mt-1 text-sm text-black/60">{plan.tagline}</p>
              <p className="mt-6 flex items-end gap-1">
                <span className="text-4xl font-black tracking-tight">{formatIdr(price)}</span>
                {price > 0 && <span className="pb-1 text-sm text-black/55">/{yearly ? 'year' : 'month'}</span>}
              </p>
              {pro && yearly && <p className="mt-1 text-xs text-black/55">≈ {formatIdr(Math.round(plan.priceYearly / 12))} per month</p>}
              {!pro && <p className="mt-1 text-xs text-black/55">Free forever, no credit card</p>}

              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature.text} className={`flex items-start gap-2 ${feature.soon ? 'text-black/45' : 'text-black/80'}`}>
                    {feature.soon ? (
                      <Clock className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    ) : (
                      <Check className={`mt-0.5 h-4 w-4 flex-shrink-0 ${pro ? 'text-violet-700' : 'text-black/60'}`} aria-hidden="true" />
                    )}
                    <span>
                      {feature.text}
                      {feature.soon && <span className="ml-1.5 rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase">soon</span>}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                {action.href && !action.disabled ? (
                  action.external ? (
                    <a href={action.href} target="_blank" rel="noopener noreferrer" className={`${pro ? 'btn-primary' : 'btn-secondary'} w-full py-3`}>
                      {action.label}
                    </a>
                  ) : (
                    <Link href={action.href} className={`${pro ? 'btn-primary' : 'btn-secondary'} w-full py-3`}>
                      {action.label}
                    </Link>
                  )
                ) : (
                  <button type="button" disabled className={`${pro ? 'btn-primary' : 'btn-secondary'} w-full py-3`}>
                    {action.label}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
