import { loadConfig } from '../../config/loader.js'
import type { AIProvider, CategoryId, GeneratedPost } from '../types.js'
import { generateWithGemini } from './providers/gemini.js'
import { generateWithGitHubModels } from './providers/github-models.js'
import { generateWithGroq } from './providers/groq.js'

interface GenerateOptions {
  category: CategoryId
  existingTitles: string[]
  dryRun?: boolean
}

const buildPrompt = (category: CategoryId, promptFocus: string, existingTitles: string[]): string => {
  const avoidList = existingTitles.length > 0
    ? `\n\n다음 제목과 중복되지 않도록 하세요:\n${existingTitles.map((title) => `- ${title}`).join('\n')}`
    : ''

  return `당신은 한국의 재테크/경제 전문 블로거입니다.

다음 주제에 대한 한국어 블로그 포스트를 작성해주세요.
카테고리: ${category}
주제 범위: ${promptFocus}

요구사항:
- 제목: 60자 이내, SEO 키워드 포함
- 설명: 150-200자, 핵심 내용 요약
- 본문: 1,500-4,000자의 한국어 마크다운
- H2, H3 제목 구조 사용
- 첫 150자 안에 핵심 답변 포함
- FAQ 3-5개 포함
- 실용적이고 구체적인 정보 위주
- 한국 독자 대상

반드시 아래 JSON 형식으로만 응답하세요:
{
  "title": "포스트 제목",
  "description": "150-200자 설명",
  "content": "## 제목\\n\\n본문 마크다운...",
  "tags": ["태그1", "태그2", "태그3"],
  "faq": [
    {"question": "질문1?", "answer": "답변1"},
    {"question": "질문2?", "answer": "답변2"},
    {"question": "질문3?", "answer": "답변3"}
  ],
  "primaryKeyword": "핵심 키워드"
}${avoidList}`
}

interface ProviderEntry {
  name: AIProvider
  envVar: string
  generate: (prompt: string, apiKey: string) => Promise<GeneratedPost>
}

const runtime = globalThis as unknown as {
  console: { log: (...args: unknown[]) => void; error: (...args: unknown[]) => void }
  process: { env: Record<string, string | undefined> }
}

const providers: ProviderEntry[] = [
  { name: 'gemini', envVar: 'GEMINI_API_KEY', generate: generateWithGemini },
  { name: 'groq', envVar: 'GROQ_API_KEY', generate: generateWithGroq },
  { name: 'github-models', envVar: 'GITHUB_TOKEN', generate: generateWithGitHubModels },
]

export const generateText = async (options: GenerateOptions): Promise<GeneratedPost> => {
  const config = loadConfig()
  const categoryConfig = config.categories[options.category]

  if (!categoryConfig) {
    throw new Error(`Unknown category: ${options.category}`)
  }

  const prompt = buildPrompt(options.category, categoryConfig.prompt_focus, options.existingTitles)

  if (options.dryRun) {
    runtime.console.log(`\n[DRY RUN] 카테고리: ${options.category}`)
    runtime.console.log(`[DRY RUN] 프롬프트 (${prompt.length}자):\n`)
    runtime.console.log(prompt)

    return {
      title: `[DRY RUN] ${categoryConfig.label} 샘플 제목입니다`,
      description: `[DRY RUN] ${categoryConfig.label} 카테고리의 샘플 설명입니다. 이것은 테스트 포스트입니다.`,
      content: `## 샘플 본문\n\n이것은 드라이런 테스트 포스트입니다.\n\n### 섹션 1\n\n본문 내용이 여기에 들어갑니다.\n\n### 섹션 2\n\n추가 내용이 여기에 들어갑니다.\n\n꾸준한 재테크가 중요합니다.`,
      tags: ['테스트', '드라이런'],
      faq: [{ question: '이것은 테스트인가요?', answer: '네, 드라이런 테스트입니다.' }],
      primaryKeyword: '테스트',
    }
  }

  const errors: string[] = []

  for (const provider of providers) {
    const apiKey = runtime.process.env[provider.envVar]

    if (!apiKey) {
      runtime.console.log(`[SKIP] ${provider.name}: ${provider.envVar} 환경변수 없음`)
      continue
    }

    try {
      runtime.console.log(`[AI] ${provider.name}로 생성 시도...`)
      const result = await provider.generate(prompt, apiKey)
      runtime.console.log(`[AI] ${provider.name} 성공: "${result.title}"`)
      return result
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      runtime.console.error(`[AI] ${provider.name} 실패: ${message}`)
      errors.push(`${provider.name}: ${message}`)
    }
  }

  throw new Error(`모든 AI 프로바이더 실패:\n${errors.join('\n')}`)
}
