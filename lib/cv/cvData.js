// lib/cv/cvData.js
// Loads everything the CV needs for ONE user and maps DevFolio's column names
// to the shape the CV modules (cvModel / cvChecks / cvAi) expect.
// Works with both the browser and the server Supabase client.

/** DevFolio row -> CV row. */
export const toCvProject = (row) => ({ ...row, tags: row.tech_stack || [], code: row.github_url || null })
export const toCvExperience = (row) => ({ ...row, title: row.position, current: Boolean(row.is_current) })
export const toCvEducation = (row) => ({ ...row, current: Boolean(row.is_current) })
export const toCvProfile = (row) => (row ? { ...row, name: row.full_name || row.username || '' } : null)

/** Variant by slug, else the default one, else null (= everything marked "show in CV"). */
export const pickVariant = (variants, slug) =>
  (slug && variants.find((variant) => variant.slug === slug)) || variants.find((variant) => variant.is_default) || null

/**
 * Rows are returned unfiltered; buildCv() applies the variant / "show in CV"
 * selection. Missing tables (migration not run yet) come back empty.
 *
 * @param {any} supabase  Supabase client (browser or server)
 * @param {string} userId  owner of the CV
 * @param {{ variantSlug?: string | null, owner?: boolean }} [options]
 *   owner = true includes the private phone number (only readable by the owner)
 */
export async function getCvData(supabase, userId, { variantSlug = null, owner = false } = {}) {
  const byUser = (table) => supabase.from(table).select('*').eq('user_id', userId)

  const [profile, cvProfile, cvPrivate, projects, experiences, skills, education, certifications, variants] = await Promise.allSettled([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('cv_profiles').select('*').eq('user_id', userId).maybeSingle(),
    owner ? supabase.from('cv_private').select('phone').eq('user_id', userId).maybeSingle() : Promise.resolve({ data: null }),
    byUser('portfolio_items').order('order_index', { ascending: true }).order('created_at', { ascending: false }),
    byUser('experiences'),
    byUser('skills').order('order_index', { ascending: true }),
    byUser('education'),
    byUser('certifications').order('issue_date', { ascending: false, nullsFirst: false }),
    byUser('cv_variants').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
  ])

  const one = (result) => (result.status === 'fulfilled' && !result.value.error ? result.value.data : null)
  const rows = (result) => one(result) || []

  const cv = one(cvProfile)
  const privatePhone = one(cvPrivate)?.phone
  const variantRows = rows(variants)

  return {
    profile: toCvProfile(one(profile)),
    cvProfile: cv ? { ...cv, phone: owner && privatePhone ? privatePhone : cv.phone } : null,
    variants: variantRows,
    variant: pickVariant(variantRows, variantSlug),
    projects: rows(projects).map(toCvProject),
    experiences: rows(experiences).map(toCvExperience),
    skills: rows(skills),
    education: rows(education).map(toCvEducation),
    certifications: rows(certifications),
  }
}
