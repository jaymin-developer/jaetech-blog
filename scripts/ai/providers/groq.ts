import type { GeneratedPost } from '../../types.js'

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'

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

export const generateWithGroq = async (
  prompt: string,
  apiKey: string,
): Promise<GeneratedPost> => {
  const response = await fetchApi(GROQ_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: '당신은 한국의 재테크/경제 전문 블로거입니다. 반드시 유효한 JSON으로만 응답하세요. content 필드의 본문은 반드시 1,500자 이상 4,000자 이하의 한국어 마크다운으로 작성하세요. 짧은 글은 허용되지 않습니다.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 8192,
      response_format: { type: 'json_object' },
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Groq API error ${response.status}: ${errorBody}`)
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }

  const text = data.choices?.[0]?.message?.content
  if (!text) throw new Error('Groq 응답에 텍스트가 없습니다.')

  return JSON.parse(text) as GeneratedPost
}
