// app/api/ai/description/route.ts
// POST { github_url } -> { description }  (project description from the repo README)
import { chatCompletion, errorResponse, parseGithubRepo, readRepository, readJsonBody, requireAiUser, withAiCredit } from '@/lib/ai/server'

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAiUser(request)
    const body = await readJsonBody(request)
    const { owner, repo } = parseGithubRepo(body?.github_url)
    const language = body?.language === 'en' ? 'en' : 'id'
    const system =
      language === 'en'
        ? 'Write a professional portfolio project description in English. Only use information supported by the repository documentation; never invent features or metrics. Return only the description as plain text without markdown.'
        : 'Tulis deskripsi proyek portofolio profesional dalam bahasa Indonesia. Gunakan hanya informasi yang didukung oleh dokumentasi repositori; jangan mengarang fitur atau metrik. Kembalikan hanya teks deskripsinya dalam teks polos tanpa format markdown.'
    const description = await withAiCredit(supabase, 'description', async () => {
      const documentation = (await readRepository(owner, repo)).slice(0, 2000)
      return chatCompletion([
        { role: 'system', content: system },
        { role: 'user', content: `GitHub documentation:\n\n${documentation}` },
      ])
    })
    return Response.json({ description })
  } catch (error) {
    return errorResponse(error, 'Failed to generate description')
  }
}
