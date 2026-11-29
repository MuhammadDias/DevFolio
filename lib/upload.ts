// lib/upload.ts
// Image upload to the public "portfolio" Storage bucket (see migration 003).
// Files live under "<user_id>/<folder>/..." so storage policies can check ownership.
import type { SupabaseClient } from '@supabase/supabase-js'

export const IMAGE_BUCKET = 'portfolio'
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export function validateImage(file: File | null): string | null {
  if (!file) return null
  if (!file.type.startsWith('image/')) return 'Please choose an image file.'
  if (file.size > MAX_IMAGE_BYTES) return 'Image is larger than 5 MB.'
  return null
}

export async function uploadImage(
  supabase: SupabaseClient,
  userId: string,
  file: File,
  folder: 'avatars' | 'projects'
): Promise<string> {
  const problem = validateImage(file)
  if (problem) throw new Error(problem)

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const path = `${userId}/${folder}/${unique}.${ext}`

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { cacheControl: '31536000', contentType: file.type || undefined, upsert: false })
  if (error) throw error

  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}
