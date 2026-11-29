// lib/skills.ts
export const SKILL_CATEGORIES = ['Frontend', 'Backend', 'Database', 'DevOps', 'Mobile', 'Design', 'Other']

/** Skill level 0–100 -> label. */
export const levelLabel = (level: number | null) => {
  const value = level ?? 0
  if (value >= 90) return 'Expert'
  if (value >= 70) return 'Advanced'
  if (value >= 50) return 'Intermediate'
  if (value >= 30) return 'Basic'
  return 'Beginner'
}

/** "2024-05-01" -> "May 2024" (timezone safe). */
export function formatMonth(d: string | null) {
  if (!d) return ''
  const [year, month] = d.split('-').map(Number)
  return new Date(Date.UTC(year, (month || 1) - 1, 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}
