// app/dashboard/admin/layout.tsx — superadmin area. Non-admins get a 404
// (the database functions check admin rights again on every call).
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export const metadata = { title: 'Superadmin' }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (isAdmin !== true) notFound()

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-violet-700">Superadmin</p>
          <h1 className="text-2xl font-bold text-black">Admin dashboard</h1>
        </div>
        <nav className="flex gap-1 rounded-full border border-black/10 bg-white p-1 text-sm font-semibold">
          <Link href="/dashboard/admin" className="rounded-full px-4 py-1.5 text-black/70 hover:bg-violet-50 hover:text-violet-700">Overview</Link>
          <Link href="/dashboard/admin/users" className="rounded-full px-4 py-1.5 text-black/70 hover:bg-violet-50 hover:text-violet-700">Users</Link>
        </nav>
      </div>
      {children}
    </div>
  )
}
