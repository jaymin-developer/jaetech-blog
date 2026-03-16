import type { GeneratedPost } from '../../types.js'

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent'

interface HttpResponse {
  ok: boolean
  status: number
  text: () => Promise<string>
  json: () => Promise<unknown>
}

interface HttpRequestInit {
  method: string
  headers: Record<string, string>
  body: string
}

const fetchApi = (globalThis as unknown as {
  fetch: (input: string, init: HttpRequestInit) => Promise<HttpResponse>
}).fetch

export const generateWithGemini = async (
  prompt: string,
  apiKey: string,
): Promise<GeneratedPost> => {
  const response = await fetchApi(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Gemini API error ${response.status}: ${errorBody}`)
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini 응답에 텍스트가 없습니다.')

  return JSON.parse(text) as GeneratedPost
}
