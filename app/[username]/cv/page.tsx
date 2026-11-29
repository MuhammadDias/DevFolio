// app/[username]/cv/page.tsx — public, ATS-friendly CV built from the portfolio data.
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getCvData } from '@/lib/cv/cvData'
import { buildCv } from '@/lib/cv/cvModel'
import CvPaper, { type BuiltCv } from '@/components/cv/CvPaper'
import CvToolbar from '@/components/cv/CvToolbar'

interface Props {
  params: Promise<{ username: string }>
  searchParams: Promise<{ v?: string }>
}

async function loadCv(username: string, variantSlug: string | null) {
  const supabase = await createClient()
  const { data: profile } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle()
  if (!profile) return null
  const [data, { data: branding }] = await Promise.all([
    getCvData(supabase, profile.id, { variantSlug }),
    supabase.rpc('shows_branding', { uid: profile.id }),
  ])
  // The public row has no phone number when the owner chose to hide it.
  const cv = { ...buildCv(data, { includePhone: !data.cvProfile?.hide_phone_public }), branding: branding === true } as unknown as BuiltCv
  return { cv, variants: data.variants as { id: string; name: string; slug: string; is_default: boolean }[] }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { username } = await params
  const { v } = await searchParams
  const result = await loadCv(username, v ?? null)
  if (!result) return { title: 'CV not found' }
  const name = result.cv.name || username
  return {
    title: `CV — ${name}`,
    description: result.cv.headline || `Curriculum vitae of ${name}`,
  }
}

export default async function PublicCvPage({ params, searchParams }: Props) {
  const { username } = await params
  const { v } = await searchParams
  const result = await loadCv(username, v ?? null)
  if (!result) notFound()

  return (
    <div className="min-h-screen bg-[#dedede] px-4 pb-12 text-black">
      <CvToolbar cv={result.cv} username={username} variants={result.variants} />
      <p className="mx-auto mb-3 max-w-[820px] text-xs text-black/55">
        Single-column, ATS-friendly layout. The PDF has real, selectable text.
      </p>
      <CvPaper cv={result.cv} />
    </div>
  )
}
