// app/api/ai/cv-text/route.ts
// POST { type, cv_language, candidate, item } -> { summary, bullets }
import { errorResponse, readJsonBody, requireAiUser } from '@/lib/ai/server'
import { generateCvText, sanitizeRequest } from '@/lib/ai/cvText'

export async function POST(request: Request) {
  try {
    await requireAiUser(request)
    const body = await readJsonBody(request)
    const result = await generateCvText(sanitizeRequest(body))
    return Response.json(result)
  } catch (error) {
    return errorResponse(error, 'Failed to generate CV text')
  }
}
