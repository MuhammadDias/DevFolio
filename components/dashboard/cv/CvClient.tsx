'use client'
// components/dashboard/cv/CvClient.tsx — the CV Builder page.
import { useCallback, useState } from 'react'
import type { CvVariant } from '@/lib/types'
import CvProfileForm from './CvProfileForm'
import type { CvForm } from './initialCvForm'
import CvVariantsPanel from './CvVariantsPanel'
import CvPreviewPanel from './CvPreviewPanel'
import { useSupabase } from '../useCvAi'

interface Props {
  userId: string
  username: string
  initialForm: CvForm
  initialVariants: CvVariant[]
  variantLimit?: number | null
  /** Free plan: the CV carries a small "Made with DevFolio" footer. */
  branding?: boolean
}

export default function CvClient({ userId, username, initialForm, initialVariants, variantLimit = null, branding = false }: Props) {
  const supabase = useSupabase()
  const [variants, setVariants] = useState(initialVariants)
  const [refreshKey, setRefreshKey] = useState(0)

  const refreshPreview = useCallback(() => setRefreshKey((key) => key + 1), [])
  const reloadVariants = useCallback(async () => {
    const { data } = await supabase
      .from('cv_variants')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    setVariants(data ?? [])
    refreshPreview()
  }, [refreshPreview, supabase, userId])

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-6">
        <CvProfileForm userId={userId} username={username} initial={initialForm} variants={variants} onSaved={refreshPreview} />
        <CvVariantsPanel userId={userId} username={username} variants={variants} onChanged={reloadVariants} limit={variantLimit} />
      </div>
      <div className="xl:sticky xl:top-4 xl:self-start">
        <CvPreviewPanel userId={userId} username={username} variants={variants} refreshKey={refreshKey} branding={branding} />
      </div>
    </div>
  )
}
