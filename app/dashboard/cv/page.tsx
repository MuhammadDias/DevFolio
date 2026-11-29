// app/dashboard/cv/page.tsx
import { createClient } from '@/lib/supabase/server'
import CvClient from '@/components/dashboard/cv/CvClient'
import { initialCvForm } from '@/components/dashboard/cv/initialCvForm'

export const metadata = { title: 'CV Builder — Dashboard' }

export default async function CvBuilderPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const userId = user!.id

  const [{ data: profile }, { data: cvProfile }, { data: cvPrivate }, { data: variants }, { data: plan }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('cv_profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('cv_private').select('phone').eq('user_id', userId).maybeSingle(),
    supabase.from('cv_variants').select('*').eq('user_id', userId).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    supabase.rpc('plan_for', { uid: userId }),
  ])
  const planRow = plan as { max_cv_variants?: number | null; remove_branding?: boolean } | null

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-black">CV Builder</h1>
        <p className="mt-1 text-sm text-black/60">An ATS-friendly, one-page CV built from your portfolio, with AI writing help</p>
      </div>
      <CvClient
        userId={userId}
        username={profile?.username ?? ''}
        initialForm={initialCvForm(cvProfile, profile, cvPrivate?.phone ?? null)}
        initialVariants={variants ?? []}
        variantLimit={planRow?.max_cv_variants ?? null}
        branding={planRow ? !planRow.remove_branding : false}
      />
    </div>
  )
}
