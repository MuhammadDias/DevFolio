// app/dashboard/settings/page.tsx — account settings: password, data export, account deletion.
import { createClient } from '@/lib/supabase/server'
import AccountSettings from '@/components/dashboard/AccountSettings'

export const metadata = { title: 'Settings — Dashboard' }

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('profiles').select('username').eq('id', user!.id).single()
  const providers = ((user!.app_metadata?.providers as string[] | undefined) ?? [user!.app_metadata?.provider]).filter(Boolean) as string[]

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-black">Settings</h1>
        <p className="mt-1 text-sm text-black/60">Your account, password and data</p>
      </div>
      <AccountSettings
        userId={user!.id}
        email={user!.email ?? ''}
        username={profile?.username ?? ''}
        hasPassword={providers.includes('email')}
        providers={providers}
      />
    </div>
  )
}
