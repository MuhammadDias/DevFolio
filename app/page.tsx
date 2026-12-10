// app/page.tsx
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { HeroScrollDemo } from '@/components/demo/container-scroll-animation-demo'
import { GridPattern } from '@/components/ui/grid-pattern'
import { cn } from '@/lib/utils'
import { TestimonialsVariant } from '@/components/demo/animated-cards-stack-demo'
import PlanCards from '@/components/pricing/PlanCards'

export default async function HomePage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  // Supabase falls back to the Site URL ("/?code=...") when the callback URL is not in
  // its Redirect URLs list. Finish the sign-in instead of showing the landing page.
  const { code } = await searchParams
  if (typeof code === 'string' && /^[A-Za-z0-9-]{8,128}$/.test(code)) {
    redirect(`/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent('/dashboard')}`)
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-[#fcfcfd] overflow-x-clip relative">
      <GridPattern
        width={40}
        height={40}
        x={-1}
        y={-1}
        strokeDasharray={"4 2"}
        squares={[
          [4, 4], [8, 2], [15, 6], [22, 3], [30, 8], [35, 4]
        ]}
        className={cn(
          "[mask-image:radial-gradient(1800px_circle_at_center,white,transparent)]",
          "inset-x-0 inset-y-[-30%] h-[200%] skew-y-12 fixed z-0",
          "fill-violet-900/[0.08] stroke-violet-900/[0.08]"
        )}
      />

      <main className="relative z-10 mx-auto max-w-[1400px] px-4 py-8 sm:px-6 md:px-10 md:py-12">
        <nav className="mb-16 flex items-center justify-between gap-4">
          <span className="text-2xl font-black tracking-tight">
            <span>dev</span>
            <span className="text-violet-700">folio</span>
          </span>
          <div className="hidden items-center gap-8 text-sm font-medium text-black/65 md:flex">
            <a href="#features" className="transition hover:text-violet-700">Features</a>
            <a href="#how-it-works" className="transition hover:text-violet-700">How it works</a>
            <a href="#pricing" className="transition hover:text-violet-700">Pricing</a>
            <a href="#faq" className="transition hover:text-violet-700">FAQ</a>
          </div>
          <div className="flex gap-2 sm:gap-4">
            <Link href="/auth/login" className="px-3 py-2 text-sm font-medium text-black/65 transition hover:text-violet-700 sm:px-4">
              Sign in
            </Link>
            <Link href="/auth/register" className="rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-700">
              Get started
            </Link>
          </div>
        </nav>

        <section className="relative mb-24 flex min-h-[78svh] items-center py-8 md:min-h-[82svh]">
          {/* Product preview cards */}
          <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden="true">
            <div className="absolute right-[4%] top-[4%] w-[340px] -rotate-[5deg] rounded-2xl border border-black/10 bg-white/95 p-5 shadow-[0_20px_40px_rgba(0,0,0,0.12)]">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500" />
                <div>
                  <p className="font-semibold">Your Name</p>
                  <p className="text-xs text-black/50">Frontend Developer</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="h-16 rounded-lg bg-violet-100" />
                <div className="h-16 rounded-lg bg-fuchsia-100" />
              </div>
              <p className="mt-3 inline-flex rounded-full border border-violet-300 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">
                devfolio/yourname
              </p>
            </div>
            <div className="absolute right-[7%] top-[40%] w-[300px] rotate-[3deg] rounded-xl border border-black/10 bg-white p-5 shadow-[0_20px_45px_rgba(0,0,0,0.18)]">
              <p className="text-lg font-bold leading-none">Your Name</p>
              <p className="mt-1 text-[11px] text-black/50">hello@you.dev | github.com/you</p>
              <p className="mt-3 border-b border-black pb-0.5 text-[10px] font-bold uppercase tracking-widest">Work Experience</p>
              <div className="mt-2 space-y-1.5">
                <div className="h-1.5 w-11/12 rounded bg-black/15" />
                <div className="h-1.5 w-4/5 rounded bg-black/15" />
                <div className="h-1.5 w-3/4 rounded bg-black/15" />
              </div>
              <div className="mt-3 flex gap-1.5">
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">ATS-friendly</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">1 page ✓</span>
              </div>
            </div>
            <div className="absolute right-[2%] top-[76%] w-[290px] -rotate-[2deg] rounded-2xl border border-black/10 bg-[#0f0f14] p-4 text-white shadow-[0_14px_35px_rgba(0,0,0,0.25)]">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                <SparkIcon className="h-3.5 w-3.5" /> AI writing assistant
              </p>
              <p className="mt-2 text-sm leading-snug text-white/85">“Built a multi-user portfolio platform with Next.js and Supabase…”</p>
            </div>
          </div>

          <div className="relative z-10 w-full py-6 md:py-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-300 bg-violet-100 px-4 py-1.5">
              <SparkIcon className="h-3.5 w-3.5 text-violet-700" />
              <span className="text-xs font-bold uppercase tracking-wider text-violet-700">Portfolio + ATS CV in one place</span>
            </div>
            <h1 className="mb-6 max-w-4xl text-5xl font-black tracking-tight sm:text-6xl md:text-7xl">
              Your portfolio and CV,
              <br />
              <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent">ready in minutes</span>
            </h1>
            <p className="mb-10 max-w-2xl text-base text-black/65 md:text-xl">
              Publish a clean portfolio page, turn the same data into an ATS-friendly CV, and let AI write project descriptions and CV bullet points for you.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/auth/register" className="group inline-flex items-center gap-2 rounded-full bg-violet-600 px-8 py-4 font-semibold text-white transition hover:bg-violet-700">
                Create your portfolio free
                <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <a href="#pricing" className="rounded-full border border-black/20 bg-white/80 px-8 py-4 font-semibold transition hover:bg-black/5">
                See pricing
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-4 text-sm text-black/55">
              <span className="inline-flex items-center gap-2"><CheckIcon className="h-4 w-4 text-violet-700" /> Free plan, no credit card</span>
              <span className="inline-flex items-center gap-2"><CheckIcon className="h-4 w-4 text-violet-700" /> PDF CV download</span>
              <span className="inline-flex items-center gap-2"><CheckIcon className="h-4 w-4 text-violet-700" /> Works on any device</span>
            </div>
          </div>
        </section>

        <section className="relative z-20 -mt-20 mb-20">
          <HeroScrollDemo />
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mb-28 scroll-mt-8">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">From sign-up to a shareable link in 3 steps</h2>
            <p className="mx-auto max-w-2xl text-black/60">Fill in your details once. DevFolio keeps your portfolio and your CV in sync.</p>
          </div>
          <ol className="grid gap-6 md:grid-cols-3">
            {[
              { title: 'Claim your username', desc: 'Sign up with email, Google or Facebook and get your own page at devfolio/yourname.' },
              { title: 'Add your work', desc: 'Projects, experience, education, skills and certificates. Paste a GitHub link and AI drafts the description.' },
              { title: 'Share and apply', desc: 'Send your portfolio link and download a one-page, ATS-friendly CV tailored to the job.' },
            ].map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-black/10 bg-[#f6f6f6] p-6">
                <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mb-2 text-xl font-bold">{step.title}</h3>
                <p className="leading-relaxed text-black/60">{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="mb-28 scroll-mt-8">
          <div className="mb-12 text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300 bg-violet-100 px-4 py-1.5">
              <GiftIcon className="h-3.5 w-3.5 text-violet-700" />
              <span className="text-xs font-bold uppercase text-violet-700">Why DevFolio?</span>
            </div>
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">More than a portfolio template</h2>
            <p className="mx-auto max-w-2xl text-black/60">Everything a student, fresh graduate or developer needs to get noticed.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'Public portfolio page', desc: 'Projects with images and live links, experience timeline, education, certificates and skills, all on one responsive page.', icon: <RocketIcon className="h-5 w-5" /> },
              { title: 'ATS-friendly CV builder', desc: 'A clean single-column CV generated from your portfolio data. Download it as a PDF with real, selectable text.', icon: <EditIcon className="h-5 w-5" /> },
              { title: 'AI writing assistant', desc: 'Turn a GitHub README into a project description and get concise CV bullet points focused on the role you want.', icon: <SparkIcon className="h-5 w-5" /> },
              { title: 'CV variants per job', desc: 'One CV for developer roles, another for design. Pick the projects and experience each version shows.', icon: <CompassIcon className="h-5 w-5" /> },
              { title: 'CV quality checks', desc: 'Page count, clichés, temporary links and missing skills are flagged before a recruiter sees them.', icon: <StarIcon className="h-5 w-5" /> },
              { title: 'Secure by default', desc: 'Your data is isolated per account with row-level security. Only you can edit your portfolio.', icon: <ShieldIcon className="h-5 w-5" /> },
            ].map((feature) => (
              <div key={feature.title} className="flex items-start gap-4 rounded-xl border border-black/10 bg-[#f6f6f6] p-5 transition hover:border-violet-300">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-black/60">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why portfolio section */}
        <section className="mb-28">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">Why a portfolio matters</h2>
            <p className="mx-auto max-w-2xl text-black/60">A good portfolio helps people quickly understand what you do and what you can deliver.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: 'Stand out from the crowd', desc: 'Most applicants send the same resume template. A portfolio shows your unique value.', icon: <StarIcon className="h-6 w-6" /> },
              { title: 'Proof of skills, not just words', desc: 'Live projects and source code are tangible evidence of what you can build.', icon: <CodeIcon className="h-6 w-6" /> },
              { title: 'Control your narrative', desc: 'Tell your story your way and highlight the work you are proud of.', icon: <CompassIcon className="h-6 w-6" /> },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-black/10 bg-[#f6f6f6] p-6 transition-all hover:-translate-y-1 hover:border-violet-300">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-700">{item.icon}</div>
                <h3 className="mb-2 text-xl font-bold">{item.title}</h3>
                <p className="leading-relaxed text-black/60">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mb-28 scroll-mt-8">
          <div className="mb-10 text-center">
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">Simple pricing</h2>
            <p className="mx-auto max-w-2xl text-black/60">Start free. Upgrade when you are ready to apply seriously.</p>
          </div>
          <PlanCards
            ctas={{
              free: { label: 'Start for free', href: '/auth/register' },
              pro: { label: 'Start free, upgrade anytime', href: '/auth/register' },
            }}
          />
        </section>

        {/* Technology stack */}
        <section className="mb-28 rounded-3xl border border-black/10 bg-[#f6f6f6] p-8 md:p-12">
          <div className="mb-10 text-center">
            <h2 className="mb-3 text-3xl font-bold">Built with a modern stack</h2>
            <p className="text-black/60">Reliable, fast and secure technology</p>
          </div>
          <div className="flex flex-wrap justify-center gap-8">
            {[
              { name: 'Next.js', desc: 'React framework', icon: NextJsIcon },
              { name: 'Supabase', desc: 'Postgres + Auth', icon: SupabaseIcon },
              { name: 'Tailwind CSS', desc: 'Utility-first CSS', icon: TailwindIcon },
              { name: 'TypeScript', desc: 'Type safety', icon: TypeScriptIcon },
            ].map((tech) => (
              <div key={tech.name} className="group flex w-32 flex-col items-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-black/10 bg-white text-2xl font-bold shadow-sm transition-all duration-300 ease-out group-hover:-translate-y-2 group-hover:scale-110 group-hover:border-violet-300 group-hover:bg-violet-50 group-hover:shadow-[0_15px_35px_-10px_rgba(124,58,237,0.35)]">
                  <tech.icon className="h-8 w-8 transition-colors group-hover:text-violet-700" />
                </div>
                <div className="text-sm font-semibold text-black/80 transition-colors group-hover:text-violet-700">{tech.name}</div>
                <div className="mt-1 text-xs text-black/50">{tech.desc}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center text-sm text-black/55">+ Row-level security, file storage, PDF generation and AI writing.</div>
        </section>

        {/* Testimonial / Social proof */}
        <div className="-mx-4 mb-28 rounded-[2rem] border border-black/5 shadow-sm sm:-mx-6 md:-mx-10">
          <TestimonialsVariant />
        </div>

        {/* FAQ */}
        <section id="faq" className="mx-auto mb-28 max-w-3xl scroll-mt-8">
          <h2 className="mb-8 text-center text-3xl font-bold md:text-4xl">Frequently asked questions</h2>
          <div className="space-y-3">
            {[
              { q: 'Is the free plan really free?', a: 'Yes. You get a public portfolio, up to 6 projects, an ATS-friendly CV with PDF download and 5 AI requests every month, without a credit card.' },
              { q: 'What do I get with Pro?', a: 'Unlimited projects, up to 10 CV variants, 100 AI requests per month, 1 GB of image storage and no DevFolio branding on your portfolio and CV. Visitor analytics, custom domains and premium themes are coming next.' },
              { q: 'What happens to my data if I stop paying?', a: 'Nothing is deleted. Your account moves back to the Free plan; existing projects and CV variants stay, you just cannot add more above the free limits.' },
              { q: 'Is the CV readable by applicant tracking systems (ATS)?', a: 'Yes. The CV uses a single column, standard section headings and real text (no images or tables), which ATS software can read reliably.' },
              { q: 'Can I use it in Bahasa Indonesia?', a: 'Yes. You can write your content in any language, and the CV section headings can be switched between English and Bahasa Indonesia.' },
            ].map((item) => (
              <details key={item.q} className="group rounded-2xl border border-black/10 bg-[#f6f6f6] p-5 open:border-violet-300">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.q}
                  <span className="text-xl leading-none text-violet-700 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 leading-relaxed text-black/65">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-100 to-fuchsia-100 p-8 text-center sm:p-12">
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">Ready to build your portfolio?</h2>
          <p className="mx-auto mb-8 max-w-lg text-black/65">Create your page and your CV in minutes, then keep both up to date from one dashboard.</p>
          <Link href="/auth/register" className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-8 py-4 font-bold text-white transition hover:bg-violet-700">
            Start building for free
            <ArrowIcon className="h-4 w-4" />
          </Link>
          <p className="mt-6 text-xs text-black/55">No credit card • Free plan forever • Upgrade anytime</p>
        </section>

        {/* Footer */}
        <footer className="mt-20 border-t border-black/10 py-8 text-black/60">
          <div className="grid gap-4 text-sm md:grid-cols-2 md:items-center">
            <p>© {new Date().getFullYear()} DevFolio. All rights reserved.</p>
            <div className="flex flex-wrap gap-5 md:justify-end">
              <a href="#features" className="hover:text-violet-700">Features</a>
              <a href="#pricing" className="hover:text-violet-700">Pricing</a>
              <a href="#faq" className="hover:text-violet-700">FAQ</a>
              <Link href="/terms" className="hover:text-violet-700">Terms</Link>
              <Link href="/privacy" className="hover:text-violet-700">Privacy</Link>
              <Link href="/auth/login" className="hover:text-violet-700">Sign in</Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}

// ========== KOMPONEN ICON (inline SVG) ==========
function SparkIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
}
function ArrowIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
}
function CheckIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
}
function StarIcon({ className }: { className?: string }) {
  return <svg className={className} fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
}
function CodeIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
}
function CompassIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>
}
function GiftIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>
}
function RocketIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2.5 2.5 0 002.5-2.5V3.935M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9a3 3 0 100 6 3 3 0 000-6z" /></svg>
}
function ShieldIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
}
function EditIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
}
function QuoteIcon({ className }: { className?: string }) {
  return <svg className={className} fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" /></svg>
}
function NextJsIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 180 180" fill="currentColor"><path d="M90 0C40.294 0 0 40.294 0 90s40.294 90 90 90 90-40.294 90-90S139.706 0 90 0zm0 162c-39.764 0-72-32.236-72-72s32.236-72 72-72 72 32.236 72 72-32.236 72-72 72z"/><path d="M129.544 142.11L67.65 60.101V114.5h14.545V81.332l53.111 70.364c-12.75 9.176-28.536 14.61-45.306 14.61-42.348 0-76.814-34.466-76.814-76.814s34.466-76.814 76.814-76.814 76.814 34.466 76.814 76.814c0 13.51-3.483 26.208-9.56 37.072l2.29 3.04z"/></svg>
}
function SupabaseIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="#3ECF8E"><path d="M11.996.002c-.365 0-.712.164-.945.446L.515 13.064c-.397.48-.053 1.205.57 1.205h8.91v9.283c0 .546.666.813 1.047.417L23.49 10.94c.4-.419.1-.115-.55-1.115H14.04V.446c0-.246-.2-.444-.445-.444h-1.599z"/></svg>
}
function TailwindIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="#06B6D4"><path d="M12 5.5c-2.667 0-4.333 1.333-5 4 1-1.333 2.167-1.833 3.5-1.5.76.19 1.305.738 1.906 1.345C13.387 10.334 14.536 11.5 17 11.5c2.667 0 4.333-1.333 5-4-1 1.333-2.167 1.833-3.5 1.5-.76-.19-1.305-.738-1.906-1.345C15.613 6.666 14.464 5.5 12 5.5zM7 12.5c-2.667 0-4.333 1.333-5 4 1-1.333 2.167-1.833 3.5-1.5.76.19 1.305.738 1.906 1.345C8.387 17.334 9.536 18.5 12 18.5c2.667 0 4.333-1.333 5-4-1 1.333-2.167 1.833-3.5 1.5-.76-.19-1.305-.738-1.906-1.345C10.613 13.666 9.464 12.5 7 12.5z"/></svg>
}
function TypeScriptIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="#3178C6"><path d="M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0H1.125zm16.593 20.354c-1.35 0-2.502-.279-3.456-.837-.954-.558-1.638-1.305-2.052-2.241l2.574-1.512c.324.594.756 1.053 1.296 1.377.54.324 1.152.486 1.836.486 1.278 0 1.917-.414 1.917-1.242 0-.306-.099-.576-.297-.81-.198-.234-.522-.441-.972-.621-.45-.18-1.026-.378-1.728-.594-1.296-.414-2.232-1.017-2.808-1.809-.576-.792-.864-1.764-.864-2.916 0-1.26.432-2.313 1.296-3.159.864-.846 2.052-1.269 3.564-1.269 1.152 0 2.16.234 3.024.702.864.468 1.512 1.116 1.944 1.944l-2.484 1.512c-.27-.45-.63-.81-1.08-1.08-.45-.27-.99-.405-1.62-.405-.954 0-1.584.288-1.584.864 0 .306.108.576.324.81.216.234.558.45 1.026.648.468.198 1.08.414 1.836.648 1.296.432 2.25 1.053 2.862 1.863.612.81.918 1.827.918 3.051 0 1.296-.45 2.376-1.35 3.24-.9 1.278-2.142 1.341-3.699 1.341zm-13.734-11.43v11.16H.504V8.924h10.26v3.258H6.552v7.902h3.42V8.924h-5.988z"/></svg>
}
