// lib/types.ts

export interface Profile {
  id: string
  username: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  website: string | null
  github: string | null
  linkedin: string | null
  twitter: string | null
  contact_email: string | null
  contact_phone: string | null
  address: string | null
  map_lat: number | null
  map_lng: number | null
  created_at: string
  updated_at: string
}

export interface PortfolioItem {
  id: string
  user_id: string
  title: string
  description: string | null
  image_url: string | null
  project_url: string | null
  github_url: string | null
  tech_stack: string[] | null
  order_index: number
  is_featured: boolean
  created_at: string
  // 003_admin_features
  category: string | null
  show_in_cv: boolean
  cv_title: string | null
  role: string | null
  role_notes: string | null
  cv_summary: string | null
  cv_bullets: string[] | null
  cv_ai: CvAiRecord | null
}

/** Last AI result for an item, used to detect hand edits and unchanged input. */
export interface CvAiRecord {
  input_hash: string
  summary: string
  bullets: string[]
  generated_at: string
}

export interface Experience {
  id: string
  user_id: string
  company: string
  position: string
  start_date: string | null
  end_date: string | null
  is_current: boolean
  description: string | null
  location: string | null
  category: string | null
  show_in_cv: boolean
  cv_bullets: string[] | null
  cv_ai: CvAiRecord | null
}

export interface Skill {
  id: string
  user_id: string
  name: string
  category: string | null
  /** 0–100 */
  level: number | null
  icon: string | null
  order_index: number
  show_in_cv: boolean
}

export interface Education {
  id: string
  user_id: string
  institution: string
  degree: string | null
  field: string | null
  start_date: string | null
  end_date: string | null
  is_current: boolean
  gpa: string | null
  description: string | null
  show_in_cv: boolean
  created_at: string
}

export interface Certification {
  id: string
  user_id: string
  name: string
  issuer: string | null
  issue_date: string | null
  credential_url: string | null
  show_in_cv: boolean
  created_at: string
}

export interface CvLanguage {
  name: string
  level: string
}

export interface CvProfile {
  user_id: string
  full_name: string | null
  headline: string | null
  target_role: string | null
  summary: string | null
  email: string | null
  phone: string | null
  location: string | null
  linkedin: string | null
  github: string | null
  website: string | null
  languages: CvLanguage[]
  cv_language: 'en' | 'id'
  education_first: boolean
  hide_phone_public: boolean
  updated_at: string
}

export interface CvVariant {
  id: string
  user_id: string
  name: string
  slug: string
  headline: string | null
  target_role: string | null
  summary: string | null
  project_ids: string[]
  experience_ids: string[]
  is_default: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface PublicPortfolioData {
  profile: Profile
  projects: PortfolioItem[]
  experiences: Experience[]
  skills: Skill[]
  education: Education[]
  certifications: Certification[]
}

// Form types (omit server-generated fields)
export type ProfileFormData = Pick<
  Profile,
  | 'full_name'
  | 'bio'
  | 'website'
  | 'github'
  | 'linkedin'
  | 'twitter'
  | 'avatar_url'
  | 'contact_email'
  | 'contact_phone'
  | 'address'
  | 'map_lat'
  | 'map_lng'
>

export type ProjectFormData = Omit<
  PortfolioItem,
  'id' | 'user_id' | 'created_at'
>

export type ExperienceFormData = Omit<Experience, 'id' | 'user_id'>

export type SkillFormData = Omit<Skill, 'id' | 'user_id'>
