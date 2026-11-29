// components/dashboard/cv/initialCvForm.ts (shared by the server page and the client form)
import type { CvLanguage, CvProfile } from '@/lib/types'

export type CvForm = {
  full_name: string; headline: string; target_role: string; summary: string; email: string; phone: string
  location: string; linkedin: string; github: string; website: string; languages: CvLanguage[]
  cv_language: 'en' | 'id'; education_first: boolean; hide_phone_public: boolean
}

/** Defaults for a user without a CV profile yet: taken from the portfolio profile. */
export function initialCvForm(cv: Partial<CvProfile> | null, profile: Record<string, any> | null, privatePhone: string | null): CvForm {
  return {
    full_name: cv?.full_name ?? profile?.full_name ?? '',
    headline: cv?.headline ?? '',
    target_role: cv?.target_role ?? '',
    summary: cv?.summary ?? '',
    email: cv?.email ?? profile?.contact_email ?? '',
    phone: privatePhone ?? cv?.phone ?? profile?.contact_phone ?? '',
    location: cv?.location ?? profile?.address ?? '',
    linkedin: cv?.linkedin ?? profile?.linkedin ?? '',
    github: cv?.github ?? profile?.github ?? '',
    website: cv?.website ?? profile?.website ?? '',
    languages: Array.isArray(cv?.languages) ? cv!.languages : [],
    cv_language: cv?.cv_language === 'id' ? 'id' : 'en',
    education_first: cv?.education_first !== false,
    hide_phone_public: Boolean(cv?.hide_phone_public),
  }
}
