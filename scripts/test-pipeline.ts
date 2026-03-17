import 'dotenv/config'
import { loadConfig, getTodayCategories } from '../config/loader.js'
import type { BlogConfig } from '../config/loader.js'
import type { CategoryId } from './types.js'

// ─── 색상 및 심볼 ─────────────────────────────────────
const symbols = {
  success: '✅',
  warning: '⚠️',
  error: '❌',
  info: 'ℹ️',
}

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
}

// ─── 유틸리티 함수 ────────────────────────────────────
const log = (symbol: string, message: string, color: string = colors.reset) => {
  console.log(`${color}${symbol} ${message}${colors.reset}`)
}

const getDayName = (dayIndex: number): string => {
  const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
  return days[dayIndex]
}

const checkEnvVar = (key: string): boolean => {
  return Boolean(process.env[key])
}

// ─── 프론트매터 스키마 검증 ────────────────────────────
const validateFrontmatterSchema = (config: BlogConfig): boolean => {
  try {
    // 모든 카테고리가 CategoryId 타입에 포함되는지 확인
    const validCategories: CategoryId[] = [
      'stocks-etf',
      'real-estate',
      'saving',
      'economy-news',
      'tax',
      'subsidy',
    ]

    const configCategories = Object.keys(config.categories)
    const allValid = configCategories.every((cat) =>
      validCategories.includes(cat as CategoryId)
    )

    if (!allValid) {
      return false
    }

    // 각 카테고리의 필수 필드 확인
    for (const [, catConfig] of Object.entries(config.categories)) {
      const cat = catConfig as unknown as Record<string, unknown>
      if (
        !cat.label ||
        !Array.isArray(cat.unsplash_keywords) ||
        !cat.default_image ||
        !cat.prompt_focus
      ) {
        return false
      }
    }

    // schedule 검증
    if (!config.schedule.rotation || !config.schedule.posts_per_day) {
      return false
    }

    // generation 검증
    if (
      !config.generation.min_length_chars ||
      !config.generation.max_length_chars ||
      !config.generation.tone
    ) {
      return false
    }

    // images 검증
    if (!config.images.source || !config.images.width || !config.images.height) {
      return false
    }

    return true
  } catch {
    return false
  }
}

// ─── AI 프롬프트 미리보기 생성 ────────────────────────
const generatePromptPreview = (config: BlogConfig, categoryId: string): string => {
  const category = config.categories[categoryId as CategoryId]
  if (!category) return ''

  return `주제: ${category.label}
포커스: ${category.prompt_focus}
길이: ${config.generation.min_length_chars}-${config.generation.max_length_chars}자
톤: ${config.generation.tone}`
}

// ─── Unsplash 검색어 매핑 출력 ────────────────────────
const printUnsplashMapping = (config: BlogConfig, categoryIds: string[]): void => {
  console.log(`\n${colors.cyan}📸 Unsplash 검색어 매핑:${colors.reset}`)
  for (const catId of categoryIds) {
    const category = config.categories[catId as CategoryId]
    if (category) {
      const keywords = category.unsplash_keywords.join(', ')
      console.log(`  ${catId}: ${keywords}`)
    }
  }
}

// ─── 메인 테스트 함수 ─────────────────────────────────
const runPipelineTest = async (): Promise<void> => {
  console.log(`${colors.cyan}🔍 파이프라인 검증 시작${colors.reset}\n`)

  // 1. 설정 파일 로드
  let config: BlogConfig
  try {
    config = loadConfig()
    const categoryCount = Object.keys(config.categories).length
    log(symbols.success, `blog-config.yml 로드 성공 (${categoryCount}개 카테고리)`, colors.green)
  } catch (error) {
    log(symbols.error, `blog-config.yml 로드 실패: ${error instanceof Error ? error.message : String(error)}`, colors.red)
    process.exit(1)
  }

  // 2. 오늘 요일의 카테고리 출력
  const today = new Date()
  const dayIndex = today.getDay()
  const dayName = getDayName(dayIndex)
  const todayCategories = getTodayCategories(config)

  const categoryLabels = todayCategories
    .map((catId) => config.categories[catId as CategoryId]?.label || catId)
    .join(', ')

  log(
    symbols.success,
    `오늘(${dayName}) 카테고리: ${todayCategories.join(', ')}`,
    colors.green
  )
  console.log(`  → 레이블: ${categoryLabels}`)

  // 3. AI 프롬프트 미리보기
  console.log(`\n${colors.cyan}🤖 AI 프롬프트 미리보기:${colors.reset}`)
  for (const catId of todayCategories) {
    const preview = generatePromptPreview(config, catId)
    console.log(`\n  [${catId}]`)
    for (const line of preview.split('\n')) {
      console.log(`    ${line}`)
    }
  }

  printUnsplashMapping(config, todayCategories)

  console.log(`\n${colors.cyan}🔐 환경변수 확인:${colors.reset}`)

  const envVars = [
    { key: 'GEMINI_API_KEY', required: false },
    { key: 'GROQ_API_KEY', required: false },
    { key: 'UNSPLASH_ACCESS_KEY', required: false },
  ]

  const envStatus: Record<string, boolean> = {}
  for (const { key } of envVars) {
    const exists = checkEnvVar(key)
    envStatus[key] = exists
    const symbol = exists ? symbols.success : symbols.warning
    const color = exists ? colors.green : colors.yellow
    const status = exists ? '설정됨' : '미설정'
    log(symbol, `${key}: ${status}`, color)
  }

  console.log(`\n${colors.cyan}📋 프론트매터 스키마:${colors.reset}`)
  const schemaValid = validateFrontmatterSchema(config)
  if (schemaValid) {
    log(symbols.success, '프론트매터 스키마 검증 통과', colors.green)
  } else {
    log(symbols.error, '프론트매터 스키마 검증 실패', colors.red)
    process.exit(1)
  }

  const withApi = process.argv.includes('--with-api')
  if (withApi) {
    console.log(`\n${colors.cyan}🌐 API 연결 테스트:${colors.reset}`)

    if (envStatus.GEMINI_API_KEY) {
      try {
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY!,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: '테스트 메시지',
                  },
                ],
              },
            ],
          }),
        })

        if (response.ok) {
          log(symbols.success, 'Gemini API 연결 성공', colors.green)
        } else {
          log(symbols.warning, `Gemini API 응답 오류: ${response.status}`, colors.yellow)
        }
      } catch (error) {
        log(symbols.warning, `Gemini API 연결 실패: ${error instanceof Error ? error.message : String(error)}`, colors.yellow)
      }
    } else {
      log(symbols.warning, 'Gemini API 테스트 스킵 (환경변수 미설정)', colors.yellow)
    }

    if (envStatus.UNSPLASH_ACCESS_KEY) {
      try {
        const response = await fetch('https://api.unsplash.com/search/photos?query=test&per_page=1', {
          headers: {
            'Authorization': `Client-ID ${process.env.UNSPLASH_ACCESS_KEY!}`,
          },
        })

        if (response.ok) {
          log(symbols.success, 'Unsplash API 연결 성공', colors.green)
        } else {
          log(symbols.warning, `Unsplash API 응답 오류: ${response.status}`, colors.yellow)
        }
      } catch (error) {
        log(symbols.warning, `Unsplash API 연결 실패: ${error instanceof Error ? error.message : String(error)}`, colors.yellow)
      }
    } else {
      log(symbols.warning, 'Unsplash API 테스트 스킵 (환경변수 미설정)', colors.yellow)
    }
  }

  console.log(`\n${colors.cyan}✨ 파이프라인 검증 완료${colors.reset}\n`)
}

// ─── 실행 ─────────────────────────────────────────────
runPipelineTest().catch((error) => {
  console.error(`${colors.red}${symbols.error} 예상치 못한 오류: ${error instanceof Error ? error.message : String(error)}${colors.reset}`)
  process.exit(1)
})
