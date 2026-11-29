// components/legal/LegalPage.tsx — shared layout for /terms and /privacy.
import Link from 'next/link'

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || ''

export function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-violet-700 underline">{CONTACT_EMAIL}</a>
  ) : (
    <span>alamat kontak yang tercantum di situs ini</span>
  )
}

export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fcfcfd] px-4 py-10 text-black sm:px-6">
      <div className="mx-auto max-w-3xl">
        <nav className="mb-10 flex items-center justify-between">
          <Link href="/" className="text-2xl font-black tracking-tight">dev<span className="text-violet-700">folio</span></Link>
          <div className="flex gap-4 text-sm text-black/60">
            <Link href="/terms" className="hover:text-violet-700">Terms</Link>
            <Link href="/privacy" className="hover:text-violet-700">Privacy</Link>
          </div>
        </nav>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-black/50">Terakhir diperbarui: {updated}</p>
        <article className="legal mt-8 space-y-6 leading-relaxed text-black/75 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-black [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </article>
        <footer className="mt-16 border-t border-black/10 pt-6 text-sm text-black/50">
          © {new Date().getFullYear()} DevFolio · <Link href="/" className="hover:text-violet-700">Beranda</Link>
        </footer>
      </div>
    </div>
  )
}
