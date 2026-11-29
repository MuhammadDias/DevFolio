'use client'
// components/cv/CvToolbar.tsx — back link, variant switcher and PDF download for the public CV.
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { ArrowLeft, Download, LoaderCircle } from 'lucide-react'
import { downloadCvPdf } from '@/lib/cv/downloadCv'
import type { BuiltCv } from './CvPaper'

interface Props {
  cv: BuiltCv
  username: string
  variants: { id: string; name: string; slug: string; is_default: boolean }[]
}

export default function CvToolbar({ cv, username, variants }: Props) {
  const router = useRouter()
  const [downloading, setDownloading] = useState(false)

  async function handleDownload() {
    if (downloading) return
    setDownloading(true)
    try {
      await downloadCvPdf(cv)
    } catch (error) {
      console.error('CV PDF generation failed:', error)
      toast.error('Could not create the PDF, please try again.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <header className="sticky top-0 z-10 mx-auto flex max-w-[820px] flex-wrap items-center gap-2 bg-[#dedede] py-3">
      <Link href={`/${username}`} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-black/60 hover:text-black">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Portfolio
      </Link>
      {variants.length > 1 && (
        <select
          className="ml-auto min-h-[44px] rounded-full border border-black/15 bg-white px-3 text-sm"
          value={cv.variant?.slug || ''}
          onChange={(event) => router.push(event.target.value ? `/${username}/cv?v=${encodeURIComponent(event.target.value)}` : `/${username}/cv`)}
          aria-label="CV version"
        >
          {!variants.some((variant) => variant.is_default) && <option value="">All</option>}
          {variants.map((variant) => (
            <option key={variant.id} value={variant.slug}>
              {variant.name}
            </option>
          ))}
        </select>
      )}
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className={`btn-primary min-h-[44px] ${variants.length > 1 ? '' : 'ml-auto'}`}
      >
        {downloading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        {downloading ? 'Creating PDF…' : 'Download PDF'}
      </button>
    </header>
  )
}
