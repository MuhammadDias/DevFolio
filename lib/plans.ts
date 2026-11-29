// lib/plans.ts
// Plan definitions for the UI (landing page, billing page). The limits that
// actually apply are stored and enforced in the database (migration 005);
// keep both in sync when changing a plan.

export type PlanId = 'free' | 'pro'

export interface PlanFeature {
  text: string
  /** Not built yet: shown as "coming soon". */
  soon?: boolean
}

export interface PlanInfo {
  id: PlanId
  name: string
  tagline: string
  priceMonthly: number
  priceYearly: number
  limits: { projects: number | null; cvVariants: number | null; aiPerMonth: number; storageMb: number }
  features: PlanFeature[]
}

export const PLANS: PlanInfo[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Everything you need to publish your first portfolio.',
    priceMonthly: 0,
    priceYearly: 0,
    limits: { projects: 6, cvVariants: 1, aiPerMonth: 5, storageMb: 20 },
    features: [
      { text: 'Public portfolio at /yourname' },
      { text: 'Up to 6 projects' },
      { text: 'Unlimited experience, education, skills & certificates' },
      { text: 'ATS-friendly CV with PDF download' },
      { text: 'CV quality checks' },
      { text: '5 AI writing requests / month' },
      { text: '20 MB image storage' },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For job seekers who want to stand out.',
    priceMonthly: 29000,
    priceYearly: 249000,
    limits: { projects: null, cvVariants: 10, aiPerMonth: 100, storageMb: 1024 },
    features: [
      { text: 'Unlimited projects' },
      { text: 'Up to 10 CV variants (one per job type)' },
      { text: '100 AI writing requests / month' },
      { text: 'No DevFolio branding on portfolio & CV' },
      { text: '1 GB image storage' },
      { text: 'Visitor analytics', soon: true },
      { text: 'Custom domain', soon: true },
      { text: 'Premium themes', soon: true },
    ],
  },
]

export const getPlan = (id: string | null | undefined): PlanInfo => PLANS.find((plan) => plan.id === id) ?? PLANS[0]

export const formatIdr = (value: number) =>
  value === 0 ? 'Rp 0' : `Rp ${value.toLocaleString('id-ID')}`

/** Where "Upgrade" sends people until a payment gateway is connected (e.g. a WhatsApp or email link). */
export const UPGRADE_URL = process.env.NEXT_PUBLIC_UPGRADE_URL || ''

/** Shape returned by the my_plan_status() database function. */
export interface PlanStatus {
  plan: {
    id: PlanId
    name: string
    max_projects: number | null
    max_cv_variants: number | null
    ai_per_month: number
    storage_mb: number
    remove_branding: boolean
  }
  status: string
  current_period_end: string | null
  usage: { projects: number; cv_variants: number; ai_this_month: number; storage_bytes: number }
}
