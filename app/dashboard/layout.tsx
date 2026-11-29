import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import DashboardSidebar from '@/components/dashboard/Sidebar'
import DashboardShell from '@/components/dashboard/DashboardShell'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: planId }] = await Promise.all([
    supabase.from('profiles').select('username, full_name, avatar_url').eq('id', user.id).single(),
    supabase.rpc('current_plan_id', { uid: user.id }),
  ])

  return (
    <DashboardShell
      sidebar={
        <DashboardSidebar
          username={profile?.username ?? ''}
          fullName={profile?.full_name ?? ''}
          avatarUrl={profile?.avatar_url ?? null}
          planId={typeof planId === 'string' ? planId : 'free'}
        />
      }
    >
      {children}
    </DashboardShell>
  )
}
