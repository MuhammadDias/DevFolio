// app/api/ai/cv-text/route.ts
// POST { type, cv_language, candidate, item } -> { summary, bullets }
import { errorResponse, readJsonBody, requireAiUser, withAiCredit } from '@/lib/ai/server'
import { generateCvText, sanitizeRequest } from '@/lib/ai/cvText'

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAiUser(request)
    const body = await readJsonBody(request)
    const input = sanitizeRequest(body)
    const result = await withAiCredit(supabase, `cv:${input.type}`, () => generateCvText(input))
    return Response.json(result)
  } catch (error) {
    return errorResponse(error, 'Failed to generate CV text')
  }
}
