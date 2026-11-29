import Link from 'next/link'
import { Award, Briefcase, FileUser, FolderOpen, GraduationCap, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getSiteUrl } from '@/lib/siteUrl'
import ProfileForm from '@/components/dashboard/ProfileForm'

export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const count = (table: string) =>
    supabase.from(table).select('*', { count: 'exact', head: true }).eq('user_id', user!.id)

  const siteUrl = await getSiteUrl()
  const [{ data: profile }, projects, experiences, skills, education, certifications] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user!.id).single(),
    count('portfolio_items'),
    count('experiences'),
    count('skills'),
    count('education'),
    count('certifications'),
  ])

  const stats = [
    { label: 'Projects', value: projects.count ?? 0, icon: FolderOpen, href: '/dashboard/projects' },
    { label: 'Experience', value: experiences.count ?? 0, icon: Briefcase, href: '/dashboard/experiences' },
    { label: 'Skills', value: skills.count ?? 0, icon: Zap, href: '/dashboard/skills' },
    { label: 'Education', value: education.count ?? 0, icon: GraduationCap, href: '/dashboard/education' },
    { label: 'Certificates', value: certifications.count ?? 0, icon: Award, href: '/dashboard/certifications' },
  ]

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-black">Dashboard</h1>
        <p className="mt-1 text-sm text-black/60">Manage your portfolio content</p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="card-dark flex flex-col items-center gap-1 py-4 text-center transition hover:border-violet-400">
            <Icon className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <div className="text-2xl font-bold leading-none text-black">{value}</div>
            <div className="text-[11px] uppercase tracking-wider text-black/60">{label}</div>
          </Link>
        ))}
      </div>

      {/* Public URL banner */}
      <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-violet-300/60 bg-violet-100 px-5 py-4 sm:flex-row sm:items-center">
        <div className="w-full overflow-hidden">
          <p className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-violet-700">Your public portfolio</p>
          <p className="truncate text-sm font-medium text-black">
            {siteUrl.replace(/^https?:\/\//, '')}/{profile?.username}
          </p>
        </div>
        <div className="flex w-full flex-shrink-0 gap-2 sm:w-auto">
          <a href={`/${profile?.username}/cv`} target="_blank" rel="noopener noreferrer" className="btn-secondary flex-1 px-4 py-2 text-xs sm:flex-none">
            <FileUser className="h-4 w-4" /> CV
          </a>
          <a href={`/${profile?.username}`} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 px-4 py-2 text-xs sm:flex-none">
            View live ↗
          </a>
        </div>
      </div>

      {/* Profile form */}
      <div className="card-dark">
        <h2 className="mb-5 text-base font-bold text-black">Edit Profile</h2>
        <ProfileForm profile={profile} />
      </div>
    </div>
  )
}
