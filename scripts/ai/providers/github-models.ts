import type { GeneratedPost } from '../../types.js'

const GITHUB_MODELS_ENDPOINT = 'https://models.inference.ai.azure.com/chat/completions'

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

export const generateWithGitHubModels = async (
  prompt: string,
  apiKey: string,
): Promise<GeneratedPost> => {
  const response = await fetchApi(GITHUB_MODELS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: '당신은 한국의 재테크/경제 전문 블로거입니다. 반드시 유효한 JSON으로만 응답하세요.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`GitHub Models API error ${response.status}: ${errorBody}`)
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }

  const text = data.choices?.[0]?.message?.content
  if (!text) throw new Error('GitHub Models 응답에 텍스트가 없습니다.')

  const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) ?? text.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? (jsonMatch[1] ?? jsonMatch[0]) : text

  return JSON.parse(jsonStr) as GeneratedPost
}
