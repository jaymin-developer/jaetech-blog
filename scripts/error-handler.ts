import type { PipelineError } from './types.js'

interface CreateErrorIssueOptions {
  dryRun?: boolean
}

interface GitHubIssue {
  number: number
  title: string
}

interface RuntimeConfig {
  token: string
  owner: string
  repo: string
  apiBaseUrl: string
}

const PIPELINE_ERROR_LABEL = 'pipeline-error'

const createIssueTitle = (stage: PipelineError['stage']): string =>
  `🚨 콘텐츠 생성 파이프라인 에러: [${stage}]`

const createIssueBody = (error: PipelineError): string => {
  const recoverableText = error.recoverable ? '예' : '아니오'

  return [
    '## 에러 요약',
    '',
    `- 발생 단계: ${error.stage}`,
    `- 복구 가능 여부: ${recoverableText}`,
    `- 메시지: ${error.message}`,
    '',
    '## 조치 방법',
    '',
    '1. Actions 로그에서 같은 실행(run)의 상세 스택 트레이스를 확인하세요.',
    '2. 환경 변수(GEMINI_API_KEY, GROQ_API_KEY, GITHUB_TOKEN, UNSPLASH_ACCESS_KEY) 설정을 점검하세요.',
    '3. recoverable이 `예`인 경우에는 다음 스케줄 실행에서 자동 복구될 수 있습니다.',
    '4. 동일 에러가 반복되면 해당 stage의 모듈을 점검한 뒤 수동 재실행하세요.',
  ].join('\n')
}

const createCommentBody = (error: PipelineError): string => [
  '동일 stage 에러가 다시 발생했습니다.',
  '',
  `- 발생 단계: ${error.stage}`,
  `- 메시지: ${error.message}`,
  `- 복구 가능 여부: ${error.recoverable ? '예' : '아니오'}`,
].join('\n')

const getRuntimeConfig = (): RuntimeConfig => {
  const token = process.env['GITHUB_TOKEN']
  const repository = process.env['GITHUB_REPOSITORY']

  if (!token) {
    throw new Error('GITHUB_TOKEN 환경변수가 없습니다.')
  }

  if (!repository) {
    throw new Error('GITHUB_REPOSITORY 환경변수가 없습니다. (예: owner/repo)')
  }

  const [owner, repo] = repository.split('/')

  if (!owner || !repo) {
    throw new Error(`GITHUB_REPOSITORY 형식이 올바르지 않습니다: ${repository}`)
  }

  return {
    token,
    owner,
    repo,
    apiBaseUrl: process.env['GITHUB_API_URL'] ?? 'https://api.github.com',
  }
}

const createHeaders = (token: string): Record<string, string> => ({
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
  'User-Agent': 'jaetech-blog-pipeline',
})

const findOpenIssueByStage = async (
  config: RuntimeConfig,
  title: string,
): Promise<GitHubIssue | null> => {
  const url = new URL(`${config.apiBaseUrl}/repos/${config.owner}/${config.repo}/issues`)
  url.searchParams.set('state', 'open')
  url.searchParams.set('labels', PIPELINE_ERROR_LABEL)
  url.searchParams.set('per_page', '100')

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: createHeaders(config.token),
  })

  if (!response.ok) {
    throw new Error(`열린 이슈 조회 실패: ${response.status} ${response.statusText}`)
  }

  const issues = (await response.json()) as GitHubIssue[]
  return issues.find((issue) => issue.title === title) ?? null
}

const createIssue = async (
  config: RuntimeConfig,
  title: string,
  body: string,
): Promise<void> => {
  const response = await fetch(
    `${config.apiBaseUrl}/repos/${config.owner}/${config.repo}/issues`,
    {
      method: 'POST',
      headers: createHeaders(config.token),
      body: JSON.stringify({
        title,
        body,
        labels: [PIPELINE_ERROR_LABEL],
      }),
    },
  )

  if (!response.ok) {
    throw new Error(`이슈 생성 실패: ${response.status} ${response.statusText}`)
  }
}

const addComment = async (
  config: RuntimeConfig,
  issueNumber: number,
  body: string,
): Promise<void> => {
  const response = await fetch(
    `${config.apiBaseUrl}/repos/${config.owner}/${config.repo}/issues/${issueNumber}/comments`,
    {
      method: 'POST',
      headers: createHeaders(config.token),
      body: JSON.stringify({ body }),
    },
  )

  if (!response.ok) {
    throw new Error(`이슈 코멘트 추가 실패: ${response.status} ${response.statusText}`)
  }
}

export const createErrorIssue = async (
  error: PipelineError,
  options?: CreateErrorIssueOptions,
): Promise<void> => {
  const issueTitle = createIssueTitle(error.stage)
  const issueBody = createIssueBody(error)

  if (options?.dryRun) {
    console.log('[DRY RUN] GitHub Issue 생성 시뮬레이션')
    console.log(`[DRY RUN] title: ${issueTitle}`)
    console.log(`[DRY RUN] labels: ${PIPELINE_ERROR_LABEL}`)
    console.log(`[DRY RUN] body:\n${issueBody}`)
    return
  }

  const runtimeConfig = getRuntimeConfig()
  const existingIssue = await findOpenIssueByStage(runtimeConfig, issueTitle)

  if (existingIssue) {
    await addComment(runtimeConfig, existingIssue.number, createCommentBody(error))
    console.log(`[ERROR] 기존 이슈 #${existingIssue.number}에 코멘트를 추가했습니다.`)
    return
  }

  await createIssue(runtimeConfig, issueTitle, issueBody)
  console.log('[ERROR] 파이프라인 에러 이슈를 생성했습니다.')
}
