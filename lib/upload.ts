// lib/upload.ts
// Image upload to the public "portfolio" Storage bucket (see migration 003).
// Files live under "<user_id>/<folder>/..." so storage policies can check ownership.
// The bucket itself also enforces size (5 MB) and the MIME whitelist server-side.
import type { SupabaseClient } from '@supabase/supabase-js'

export const IMAGE_BUCKET = 'portfolio'
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Allowed types -> file extension. SVG is excluded on purpose (it can carry script). */
const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

export function validateImage(file: File | null): string | null {
  if (!file) return null
  if (!ALLOWED_TYPES[file.type]) return 'Please choose a PNG, JPG, WebP, GIF or AVIF image.'
  if (file.size > MAX_IMAGE_BYTES) return 'Image is larger than 5 MB.'
  if (file.size === 0) return 'The file is empty.'
  return null
}

/** Checks the file's first bytes, so a renamed HTML/script file is not accepted as an image. */
async function sniffImageType(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to))
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  if (ascii(0, 4) === 'GIF8') return 'image/gif'
  if (ascii(4, 8) === 'ftyp' && /^avi[fs]$/.test(ascii(8, 12))) return 'image/avif'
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
  const sniffed = await sniffImageType(file)
  if (!sniffed) throw new Error('This file is not a valid image.')

  // Extension and content type come from the detected type, never from the file name.
  const ext = ALLOWED_TYPES[sniffed]
  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const path = `${userId}/${folder}/${unique}.${ext}`

  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { cacheControl: '31536000', contentType: sniffed, upsert: false })
  if (error) throw error

  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}
