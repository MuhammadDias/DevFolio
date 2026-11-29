import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import DashboardSidebar from '@/components/dashboard/Sidebar'
import DashboardShell from '@/components/dashboard/DashboardShell'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: planId }, { data: isAdmin }] = await Promise.all([
    // '*' so this keeps working before migration 007 adds the suspension columns
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.rpc('current_plan_id', { uid: user.id }),
    supabase.rpc('is_admin'),
  ])
  const suspendedAt: string | null = profile?.suspended_at ?? null

  return (
    <DashboardShell
      sidebar={
        <DashboardSidebar
          username={profile?.username ?? ''}
          fullName={profile?.full_name ?? ''}
          avatarUrl={profile?.avatar_url ?? null}
          planId={typeof planId === 'string' ? planId : 'free'}
          isAdmin={isAdmin === true}
        />
      }
    >
      {suspendedAt && (
        <div role="alert" className="border-b border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 sm:px-8">
          <strong>Your account is suspended.</strong> Your portfolio and CV are hidden from the public and AI features are disabled.
          {profile?.suspended_reason ? <> Reason: {profile.suspended_reason}.</> : null} Contact the DevFolio admin if you think this is a mistake.
        </div>
      )}
      {children}
    </DashboardShell>
  )
}
