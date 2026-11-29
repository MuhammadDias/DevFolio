'use client'
// components/dashboard/Sidebar.tsx
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { safeImageSrc } from '@/lib/safeUrl'
import { Award, Briefcase, CreditCard, ExternalLink, Settings, ShieldCheck, FileUser, FolderOpen, GraduationCap, LayoutGrid, Zap } from 'lucide-react'

interface Props {
  username: string
  fullName: string
  avatarUrl: string | null
  planId?: string
  isAdmin?: boolean
}

const NAV = [
  { href: '/dashboard',                label: 'Overview',       icon: LayoutGrid },
  { href: '/dashboard/projects',       label: 'Projects',       icon: FolderOpen },
  { href: '/dashboard/experiences',    label: 'Experience',     icon: Briefcase },
  { href: '/dashboard/skills',         label: 'Skills',         icon: Zap },
  { href: '/dashboard/education',      label: 'Education',      icon: GraduationCap },
  { href: '/dashboard/certifications', label: 'Certifications', icon: Award },
  { href: '/dashboard/cv',             label: 'CV Builder',     icon: FileUser },
  { href: '/dashboard/billing',        label: 'Plan & Billing', icon: CreditCard },
  { href: '/dashboard/settings',       label: 'Settings',       icon: Settings },
]

const ADMIN_NAV = { href: '/dashboard/admin', label: 'Superadmin', icon: ShieldCheck }

export default function DashboardSidebar({ username, fullName, avatarUrl, planId = 'free', isAdmin = false }: Props) {
  const pathname  = usePathname()
  const router    = useRouter()
  const supabase  = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <aside
      className="w-full flex flex-col h-full bg-[#f6f6f6] border-r border-black/10"
    >
      {/* Logo */}
      <div className="p-5 pb-4">
        <span className="text-xl font-black tracking-tight">dev<span className="text-violet-700">folio</span></span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {(isAdmin ? [...NAV, ADMIN_NAV] : NAV).map(item => {
          const active = item.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150
                ${active
                  ? 'bg-violet-100 text-violet-700 border-l-2 border-violet-700'
                  : 'text-black/60 hover:text-black hover:bg-black/5 border-l-2 border-transparent'
                }`}
            >
              <item.icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Public link */}
      <div className="px-2 pb-2">
        <a
          href={`/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                     text-black/60 hover:text-black hover:bg-black/5 transition-all"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          View Portfolio
        </a>
      </div>

      {/* Profile footer */}
      <div className="p-3 border-t border-black/10">
        <div className="flex items-center gap-2.5 px-2 py-2">
          {/* Avatar */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-xs font-bold text-white flex-shrink-0 overflow-hidden">
            {safeImageSrc(avatarUrl)
              ? <img src={safeImageSrc(avatarUrl)!} alt="" className="w-full h-full object-cover" />
              : (fullName?.[0] ?? username?.[0] ?? '?').toUpperCase()
            }
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-black truncate">{fullName || username}</div>
            <div className="flex items-center gap-1.5 text-xs text-black/55">
              <span className="truncate">@{username}</span>
              <Link
                href="/dashboard/billing"
                className={`flex-shrink-0 rounded-full px-1.5 py-px text-[10px] font-bold uppercase ${planId === 'pro' ? 'bg-violet-600 text-white' : 'bg-black/10 text-black/60 hover:bg-violet-100 hover:text-violet-700'}`}
                title={planId === 'pro' ? 'Pro plan' : 'Free plan: upgrade'}
              >
                {planId === 'pro' ? 'Pro' : 'Free'}
              </Link>
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full mt-1 text-left px-3 py-2 rounded-lg text-sm text-black/60
                     hover:text-red-500 hover:bg-red-500/10 transition-all"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
