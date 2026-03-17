import 'dotenv/config'
import { appendFileSync, mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import { getTodayCategories, loadConfig } from '../config/loader.js'
import { generateText } from './ai/generate-text.js'
import { fetchImage } from './images/fetch-image.js'
import type { CategoryId, PipelineResult } from './types.js'
import { buildMarkdownPost, getExistingTitles, validateContent } from './validate/content-validator.js'

const CATEGORY_IDS: ReadonlySet<CategoryId> = new Set([
  'stocks-etf',
  'real-estate',
  'saving',
  'economy-news',
  'tax',
  'subsidy',
])

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const categoryArg = args.find((arg) => arg.startsWith('--category='))?.split('=')[1]
const dateArg = args.find((arg) => arg.startsWith('--date='))?.split('=')[1]

const isCategoryId = (value: string): value is CategoryId => CATEGORY_IDS.has(value as CategoryId)

const normalizeDateArg = (raw?: string): string | null => {
  if (!raw) {
    return null
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new Error(`잘못된 --date 형식: ${raw} (예: 2026-03-17)`)
  }

  return raw
}

const getKSTDateString = (): string => {
  const normalized = normalizeDateArg(dateArg)
  if (normalized) {
    return normalized
  }

  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

const getKSTWeekday = (dateStr: string): string => {
  const date = new Date(`${dateStr}T00:00:00+09:00`)
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    weekday: 'long',
  }).format(date).toLowerCase()
}

const getCategoriesForKST = (dateStr: string): CategoryId[] => {
  const config = loadConfig()
  const weekday = getKSTWeekday(dateStr)
  const scheduled = config.schedule.rotation[weekday] ?? getTodayCategories(config)

  return scheduled.filter(isCategoryId)
}

const toDateInKST = (dateStr: string): Date => new Date(`${dateStr}T00:00:00+09:00`)

const main = async (): Promise<void> => {
  const selectedCategory: CategoryId | undefined = categoryArg && isCategoryId(categoryArg)
    ? categoryArg
    : undefined

  if (categoryArg && !selectedCategory) {
    throw new Error(`알 수 없는 카테고리: ${categoryArg}`)
  }

  const config = loadConfig()
  const dateStr = getKSTDateString()
  const categories: CategoryId[] = selectedCategory ? [selectedCategory] : getCategoriesForKST(dateStr)

  console.log('\n═══════════════════════════════════════════')
  console.log('  콘텐츠 생성 파이프라인')
  console.log(`  날짜: ${dateStr} (KST)`)
  console.log(`  모드: ${dryRun ? 'DRY RUN' : '실제 생성'}`)
  console.log('═══════════════════════════════════════════\n')

  console.log(`카테고리: ${categories.join(', ')}`)

  const contentDir = join(process.cwd(), 'src', 'content', 'blog')
  const existingTitles = await getExistingTitles(contentDir)
  console.log(`기존 포스트: ${existingTitles.length}개\n`)

  const results: PipelineResult[] = []
  const generatedTitles = [...existingTitles]

  for (const category of categories) {
    console.log(`\n─── [${category}] 생성 시작 ───`)

    try {
      const post = await generateText({
        category,
        existingTitles: generatedTitles,
        dryRun,
      })

      const minLength = dryRun ? 0 : config.generation.min_length_chars
      const validation = validateContent(post, generatedTitles, minLength)
      if (!validation.valid) {
        console.error(`[검증 실패] ${validation.error.message}`)
        results.push({ success: false, category, error: validation.error })
        continue
      }

      const image = await fetchImage(category)
      console.log(`[이미지] ${image.credit}`)

      const output = buildMarkdownPost(post, image, category, toDateInKST(dateStr))
      console.log(`[조립] ${output.filename}`)

      if (dryRun) {
        console.log(`[DRY RUN] 파일 저장 건너뜀: ${output.filename}`)
      } else {
        mkdirSync(contentDir, { recursive: true })
        const filePath = join(contentDir, output.filename)
        writeFileSync(filePath, output.markdownContent, 'utf8')
        console.log(`[저장] ${filePath}`)
      }

      generatedTitles.push(post.title)
      results.push({ success: true, category, filename: output.filename })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.error(`[에러] ${category}: ${message}`)
      results.push({
        success: false,
        category,
        error: {
          stage: 'ai-generation',
          message,
          recoverable: false,
        },
      })
    }
  }

  const successCount = results.filter((result) => result.success).length
  const failCount = results.filter((result) => !result.success).length

  console.log('\n═══════════════════════════════════════════')
  console.log(`  결과: ${successCount}편 성공, ${failCount}편 실패`)
  console.log('═══════════════════════════════════════════\n')

  const outputPath = process.env['GITHUB_OUTPUT']
  if (outputPath) {
    appendFileSync(outputPath, `POST_COUNT=${successCount}\n`)
    appendFileSync(outputPath, `TODAY=${dateStr}\n`)
  }

  if (successCount === 0 && categories.length > 0) {
    console.error('모든 카테고리 생성 실패!')
    process.exit(1)
  }
}

main().catch((error) => {
  console.error('파이프라인 치명적 오류:', error)
  process.exit(1)
})
