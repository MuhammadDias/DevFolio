// components/cv/CvPaper.tsx
// HTML version of the CV (same structure as the PDF, see lib/cv/CvDocument.jsx).
import './cv.css'

type Link = { text: string; href?: string }
type Entry = {
  id: string
  title: string
  subtitle?: string
  period?: string
  link?: Link | null
  summary: string
  paragraph: string
  bullets: string[]
}
type Section = { id: string; title: string; paragraph?: string; entries?: Entry[]; lines?: { label: string; text: string }[] }
export type BuiltCv = {
  lang: string
  name: string
  headline: string
  contact: Link[]
  sections: Section[]
  fileName: string
  variant: { id: string; name: string; slug: string } | null
  /** Free plan: small "Made with DevFolio" footer. */
  branding?: boolean
}

/** Second line of defence: only web, mail and phone links reach the DOM. */
const linkHref = (href?: string) => (href && /^(https?:\/\/|mailto:|tel:)/i.test(href) ? href : undefined)

function ContactList({ items }: { items: Link[] }) {
  return (
    <div className="cv-contact">
      <ul>
        {items.map((item, index) => (
          <li key={`${item.text}-${index}`}>
            {linkHref(item.href) ? (
              <a href={linkHref(item.href)} target={item.href!.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
                {item.text}
              </a>
            ) : (
              <span>{item.text}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CvEntry({ entry }: { entry: Entry }) {
  return (
    <div className="cv-entry">
      <div className="cv-entry-head">
        <h3>{entry.title}</h3>
        {entry.period && <span className="cv-period">{entry.period}</span>}
      </div>
      {(entry.subtitle || entry.link) && (
        <p className="cv-subtitle">
          {entry.subtitle}
          {entry.subtitle && entry.link && <span className="cv-sep"> | </span>}
          {entry.link && (linkHref(entry.link.href) ? (
            <a href={linkHref(entry.link.href)} target="_blank" rel="noopener noreferrer">
              {entry.link.text}
            </a>
          ) : entry.link.text)}
        </p>
      )}
      {entry.summary && <p className="cv-entry-summary">{entry.summary}</p>}
      {entry.paragraph && <p>{entry.paragraph}</p>}
      {entry.bullets.length > 0 && (
        <ul>
          {entry.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function CvPaper({ cv, emptyText = 'Nothing to show in this CV yet.' }: { cv: BuiltCv; emptyText?: string }) {
  return (
    <article className="cv-paper" lang={cv.lang} aria-label="Curriculum vitae">
      <header className="cv-head">
        <h1>{cv.name || 'CV'}</h1>
        {cv.headline && <p className="cv-headline">{cv.headline}</p>}
        {cv.contact.length > 0 && <ContactList items={cv.contact} />}
      </header>

      {cv.sections.length === 0 && <p className="cv-message">{emptyText}</p>}

      {cv.sections.map((section) => (
        <section key={section.id} className="cv-section">
          <h2>{section.title}</h2>
          {section.paragraph && <p>{section.paragraph}</p>}
          {section.entries?.map((entry) => <CvEntry key={entry.id} entry={entry} />)}
          {section.lines?.map((line, index) => (
            <p key={index} className="cv-line">
              {line.label && <strong>{line.label}: </strong>}
              {line.text}
            </p>
          ))}
        </section>
      ))}
      {cv.branding && <p className="cv-branding">Made with DevFolio</p>}
    </article>
  )
}
