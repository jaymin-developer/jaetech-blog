// 콘텐츠 파이프라인 공유 타입 정의

// ─── AI 생성 결과 ─────────────────────────────────────
export interface GeneratedPost {
  title: string
  description: string
  content: string         // 마크다운 본문 (프론트매터 제외)
  tags: string[]
  faq: FaqItem[]
  primaryKeyword: string
}

export interface FaqItem {
  question: string
  answer: string
}

// ─── Unsplash 이미지 ───────────────────────────────────
export interface UnsplashImage {
  url: string             // Unsplash CDN URL (직접 사용, 다운로드 금지)
  alt: string
  credit: string          // "Photo by X on Unsplash"
  downloadUrl: string     // Unsplash download endpoint (API 정책 준수용)
}

// ─── 최종 블로그 포스트 ────────────────────────────────
export interface BlogPostOutput {
  filename: string        // YYYY-MM-DD-slug.md
  frontmatter: BlogPostFrontmatter
  markdownContent: string // 프론트매터 포함 전체 파일 내용
}

export interface BlogPostFrontmatter {
  title: string
  description: string
  pubDate: string         // ISO 날짜 문자열
  category: CategoryId
  heroImage?: string
  heroImageAlt?: string
  heroImageCredit?: string
  tags: string[]
  draft: boolean
  aiGenerated: boolean
  readingTime?: number
}

// ─── 카테고리 ──────────────────────────────────────────
export type CategoryId =
  | 'stocks-etf'
  | 'real-estate'
  | 'saving'
  | 'economy-news'
  | 'tax'
  | 'subsidy'

// ─── AI 프로바이더 ─────────────────────────────────────
export type AIProvider = 'gemini' | 'groq' | 'github-models'

export interface AIProviderConfig {
  name: AIProvider
  apiKeyEnvVar: string
  model: string
  endpoint: string
}

// ─── 에러 ──────────────────────────────────────────────
export type PipelineStage =
  | 'ai-generation'
  | 'image-fetch'
  | 'validation'
  | 'git-commit'

export interface PipelineError {
  stage: PipelineStage
  provider?: AIProvider
  message: string
  recoverable: boolean
}

// ─── 파이프라인 실행 결과 ──────────────────────────────
export interface PipelineResult {
  success: boolean
  category: CategoryId
  filename?: string       // 성공 시 생성된 파일명
  error?: PipelineError   // 실패 시 에러 정보
}
