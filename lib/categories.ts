// lib/categories.ts
// Categories are stored as comma separated text: "Web App, Design".

export const splitCategories = (value: string | null | undefined): string[] =>
  typeof value === 'string' ? value.split(',').map((item) => item.trim()).filter(Boolean) : []

/** Makes "Web Design", "web-design" and "web_design" compare equal. */
export const normalizeCategory = (value: string) =>
  String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, '-')

/** Unique categories across rows, keeping the first spelling seen. */
export function uniqueCategories(rows: { category?: string | null }[]): string[] {
  const seen = new Map<string, string>()
  rows.forEach((row) => {
    splitCategories(row.category).forEach((item) => {
      const key = normalizeCategory(item)
      if (!seen.has(key)) seen.set(key, item)
    })
  })
  return [...seen.values()]
}

export const hasCategory = (row: { category?: string | null }, category: string) =>
  !category || splitCategories(row.category).some((item) => normalizeCategory(item) === normalizeCategory(category))

/** "" -> null for optional columns. */
export const blankToNull = <T extends Record<string, unknown>>(values: T): T =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, typeof value === 'string' && value.trim() === '' ? null : value])) as T

export const isGithubRepoUrl = (value: string | null | undefined) =>
  /^https?:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+/i.test(String(value || '').trim())
