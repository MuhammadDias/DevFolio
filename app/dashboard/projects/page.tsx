// app/dashboard/projects/page.tsx
import { createClient } from '@/lib/supabase/server'
import ProjectsClient from '@/components/dashboard/ProjectsClient'

export const metadata = { title: 'Projects — Dashboard' }

export default async function ProjectsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: projects }, { data: plan }] = await Promise.all([
    supabase.from('portfolio_items').select('*').eq('user_id', user!.id).order('order_index', { ascending: true }),
    supabase.rpc('plan_for', { uid: user!.id }),
  ])
  // null = unlimited (or plans not set up yet)
  const projectLimit = (plan as { max_projects?: number | null } | null)?.max_projects ?? null

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-black">Projects</h1>
        <p className="text-black/60 text-sm mt-1">Add and manage your portfolio projects</p>
      </div>
      <ProjectsClient initialProjects={projects ?? []} userId={user!.id} projectLimit={projectLimit} />
    </div>
  )
}
