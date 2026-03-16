import type {
  GeneratedPost,
  UnsplashImage,
  BlogPostOutput,
  BlogPostFrontmatter,
  CategoryId,
  PipelineError,
} from '../types.js'

const createSlug = (title: string): string => {
  // 한글 제거하고 영문/숫자만, 나머지는 하이픈
  const romanized = title
    .toLowerCase()
    .replace(/[가-힣]+/g, '')              // 한글 제거
    .replace(/[^a-z0-9\s-]/g, '')          // 특수문자 제거
    .replace(/\s+/g, '-')                  // 공백 → 하이픈
    .replace(/-+/g, '-')                   // 연속 하이픈 정리
    .replace(/^-|-$/g, '')                 // 앞뒤 하이픈 제거

  // 한글만 있는 경우 랜덤 ID 생성
  if (!romanized) {
    return `post-${Date.now().toString(36)}`
  }

  return romanized.slice(0, 50) // 최대 50자
}

const formatDate = (date: Date): string => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const estimateReadingTime = (content: string): number => {
  // 한국어 평균 읽기 속도: ~500자/분
  const chars = content.replace(/\s/g, '').length
  return Math.max(1, Math.ceil(chars / 500))
}

export interface ValidateResult {
  valid: true
  output: BlogPostOutput
}

export interface ValidateError {
  valid: false
  error: PipelineError
}

export const validateContent = (
  post: GeneratedPost,
  existingTitles: string[],
  minChars: number = 1500,
): ValidateResult | ValidateError => {
  // 길이 검증
  if (post.content.length < minChars) {
    return {
      valid: false,
      error: {
        stage: 'validation',
        message: `콘텐츠 길이 부족: ${post.content.length}자 (최소 ${minChars}자)`,
        recoverable: true,
      },
    }
  }

  // 제목 중복 검증
  if (existingTitles.includes(post.title)) {
    return {
      valid: false,
      error: {
        stage: 'validation',
        message: `중복 제목: "${post.title}"`,
        recoverable: true,
      },
    }
  }

  // 필수 필드 검증
  if (!post.title || post.title.length < 5) {
    return {
      valid: false,
      error: {
        stage: 'validation',
        message: '제목이 너무 짧습니다 (최소 5자)',
        recoverable: true,
      },
    }
  }
  if (!post.description || post.description.length < 20) {
    return {
      valid: false,
      error: {
        stage: 'validation',
        message: '설명이 너무 짧습니다 (최소 20자)',
        recoverable: true,
      },
    }
  }

  return {
    valid: true,
    output: {} as BlogPostOutput,
  }
}

export const buildMarkdownPost = (
  post: GeneratedPost,
  image: UnsplashImage | null,
  category: CategoryId,
  date: Date = new Date(),
): BlogPostOutput => {
  const slug = createSlug(post.title)
  const dateStr = formatDate(date)
  const filename = `${dateStr}-${slug}.md`

  const frontmatter: BlogPostFrontmatter = {
    title: post.title,
    description: post.description.slice(0, 200),
    pubDate: dateStr,
    category,
    heroImage: image?.url,
    heroImageAlt: image?.alt,
    heroImageCredit: image?.credit,
    tags: post.tags.slice(0, 5),
    draft: false,
    aiGenerated: true,
    readingTime: estimateReadingTime(post.content),
  }

  // FAQ 섹션 마크다운
  const faqSection =
    post.faq.length > 0
      ? `\n\n## 자주 묻는 질문 (FAQ)\n\n${post.faq.map((f) => `### ${f.question}\n\n${f.answer}`).join('\n\n')}`
      : ''

  // YAML 프론트매터 생성
  const yamlLines = [
    '---',
    `title: "${frontmatter.title.replace(/"/g, '\\"')}"`,
    `description: "${frontmatter.description.replace(/"/g, '\\"')}"`,
    `pubDate: ${frontmatter.pubDate}`,
    `category: ${frontmatter.category}`,
  ]

  if (frontmatter.heroImage) {
    yamlLines.push(`heroImage: "${frontmatter.heroImage}"`)
  }
  if (frontmatter.heroImageAlt) {
    yamlLines.push(`heroImageAlt: "${frontmatter.heroImageAlt.replace(/"/g, '\\"')}"`)
  }
  if (frontmatter.heroImageCredit) {
    yamlLines.push(`heroImageCredit: "${frontmatter.heroImageCredit.replace(/"/g, '\\"')}"`)
  }

  yamlLines.push(`tags: [${frontmatter.tags.map((t) => `"${t}"`).join(', ')}]`)
  yamlLines.push(`draft: ${frontmatter.draft}`)
  yamlLines.push(`aiGenerated: ${frontmatter.aiGenerated}`)
  if (frontmatter.readingTime) {
    yamlLines.push(`readingTime: ${frontmatter.readingTime}`)
  }
  yamlLines.push('---')

  const markdownContent = `${yamlLines.join('\n')}\n\n${post.content}${faqSection}\n`

  return { filename, frontmatter, markdownContent }
}

export const getExistingTitles = async (contentDir: string): Promise<string[]> => {
  const { readdirSync, readFileSync } = await import('fs')
  const { join } = await import('path')

  try {
    const files = readdirSync(contentDir).filter((f: string) => f.endsWith('.md'))
    return files
      .map((file: string) => {
        const content = readFileSync(join(contentDir, file), 'utf8')
        const match = content.match(/^title:\s*"?(.+?)"?\s*$/m)
        return match?.[1] ?? ''
      })
      .filter(Boolean)
  } catch {
    return [] // 디렉토리가 없으면 빈 배열
  }
}
