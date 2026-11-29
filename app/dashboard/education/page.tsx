// app/dashboard/education/page.tsx
import { createClient } from '@/lib/supabase/server'
import EducationClient from '@/components/dashboard/EducationClient'

export const metadata = { title: 'Education — Dashboard' }

export default async function EducationPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: education } = await supabase.from('education').select('*').eq('user_id', user!.id)

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-black">Education</h1>
        <p className="mt-1 text-sm text-black/60">Schools and universities, shown on your portfolio and CV</p>
      </div>
      <EducationClient initialEducation={education ?? []} userId={user!.id} />
    </div>
  )
}
