// app/dashboard/certifications/page.tsx
import { createClient } from '@/lib/supabase/server'
import CertificationsClient from '@/components/dashboard/CertificationsClient'

export const metadata = { title: 'Certifications — Dashboard' }

export default async function CertificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: certifications } = await supabase.from('certifications').select('*').eq('user_id', user!.id)

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-black">Certifications</h1>
        <p className="mt-1 text-sm text-black/60">Courses and certificates, shown on your portfolio and CV</p>
      </div>
      <CertificationsClient initialCertifications={certifications ?? []} userId={user!.id} />
    </div>
  )
}
