# 📈 재테크 인사이트

AI가 분석하는 매일의 재테크 인사이트 블로그입니다.

주식/ETF, 부동산, 절약, 경제 뉴스, 세금, 지원금 등 다양한 재테크 정보를 매일 자동으로 생성하고, 검토 후 발행하는 시스템입니다.

## 🔧 작동 방식

```
매일 오전 9시 → AI가 자동으로 3편의 글 생성
→ GitHub에 "Pull Request" 생성
→ 이메일 알림 수신
→ 내용 확인 후 "Merge" 버튼 클릭
→ 블로그에 자동 반영!
```

---

## 📋 초기 설정 가이드 (1회만)

### 1단계: GitHub Personal Access Token (PAT) 생성

1. [GitHub 토큰 생성 페이지](https://github.com/settings/tokens?type=beta)에 접속합니다
2. **"Generate new token"** 버튼을 클릭합니다
3. 설정:
   - **Token name**: `jaetech-blog-automation`
   - **Expiration**: 1년 (최대)
   - **Repository access**: 이 블로그 레포지토리만 선택
   - **Permissions**:
     - Contents: **Read and write**
     - Pull requests: **Read and write**
     - Issues: **Read and write**
4. **"Generate token"** 클릭 후 토큰을 복사합니다
5. ⚠️ 이 토큰은 다시 볼 수 없으니 안전한 곳에 저장하세요

### 2단계: AI API 키 발급

#### Gemini API (무료, 메인)
1. [Google AI Studio](https://aistudio.google.com/apikey)에 접속
2. Google 계정으로 로그인
3. **"Create API key"** 클릭
4. 생성된 키를 복사

#### Groq API (무료, 백업)
1. [Groq Console](https://console.groq.com/keys)에 접속
2. 계정 생성 (무료)
3. **"Create API Key"** 클릭
4. 생성된 키를 복사

#### Unsplash API (무료, 이미지)
1. [Unsplash Developers](https://unsplash.com/oauth/applications)에 접속
2. 계정 생성 후 **"New Application"** 클릭
3. 이용약관 동의 후 앱 생성
4. **"Access Key"**를 복사 (Secret Key 아님!)

### 3단계: Cloudflare 설정

1. [Cloudflare](https://dash.cloudflare.com)에 회원가입
2. 도메인 등록 (선택): Cloudflare Registrar에서 `.com` 도메인 구매 (연 ~13,000원)
3. Pages 프로젝트 연결: 자동 배포 워크플로가 처리합니다
4. [API 토큰 생성](https://dash.cloudflare.com/profile/api-tokens):
   - **"Create Token"** 클릭
   - **"Edit Cloudflare Pages"** 템플릿 선택
   - 토큰 복사
5. Account ID 확인: Cloudflare 대시보드 우측 하단에서 확인

### 4단계: GitHub Secrets 설정

이 레포지토리의 **Settings → Secrets and variables → Actions** 에서 다음 시크릿을 추가합니다:

| Secret 이름 | 설명 | 발급 위치 |
|---|---|---|
| `PAT_TOKEN` | GitHub Personal Access Token | 1단계에서 생성 |
| `GEMINI_API_KEY` | Google Gemini AI API 키 | [Google AI Studio](https://aistudio.google.com/apikey) |
| `GROQ_API_KEY` | Groq AI API 키 (백업) | [Groq Console](https://console.groq.com/keys) |
| `UNSPLASH_ACCESS_KEY` | Unsplash 이미지 API 키 | [Unsplash Developers](https://unsplash.com/oauth/applications) |
| `CLOUDFLARE_API_TOKEN` | Cloudflare 배포 토큰 | [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID | Cloudflare 대시보드 우측 하단 |

Secret 추가 방법:
1. 레포지토리 → **Settings** 탭
2. 좌측 메뉴 → **Secrets and variables** → **Actions**
3. **"New repository secret"** 클릭
4. Name에 위 표의 이름 입력, Value에 키 붙여넣기
5. **"Add secret"** 클릭

---

## 📅 매일 할 일 (PR 리뷰 + 머지)

### 1. 이메일 알림 확인
매일 오전 9시경 GitHub에서 이메일이 옵니다:
> "[자동 생성] 2026-03-17 콘텐츠"

### 2. PR 페이지 열기
이메일의 링크를 클릭하거나, GitHub 레포지토리 → **Pull requests** 탭에서 확인합니다.

### 3. 내용 확인
- **Files changed** 탭에서 생성된 글의 내용을 확인합니다
- 제목, 내용이 적절한지 간단히 확인합니다
- 문제가 있는 글이 있다면 해당 PR을 닫고(Close) 내일 새 글을 기다립니다

### 4. Merge (발행)
1. PR 페이지 상단의 **"Ready for review"** 버튼을 클릭합니다 (Draft 해제)
2. 초록색 **"Merge pull request"** 버튼을 클릭합니다
3. **"Confirm merge"**를 클릭합니다
4. 완료! 1-2분 후 블로그에 자동 반영됩니다 🎉

---

## ⚙️ 설정 변경 방법

### 블로그 이름 변경
`config/blog-config.yml` 파일에서:
```yaml
blog:
  name: "내 블로그 이름"    # 여기를 변경
  description: "블로그 설명"  # 여기를 변경
```

### 카테고리 스케줄 변경
같은 파일에서 `schedule.rotation` 부분을 수정합니다. 각 요일에 3개 카테고리를 지정합니다:
```yaml
schedule:
  rotation:
    monday:
      - stocks-etf
      - economy-news
      - saving
```

### 사이트 URL 변경 (도메인 설정 후)
`config/blog-config.yml`과 `astro.config.ts` 두 곳에서 URL을 변경합니다.

---

## 🔍 문제 해결

### "오늘 PR이 안 왔어요"
1. GitHub 레포지토리 → **Actions** 탭에서 워크플로 실행 상태 확인
2. 실패한 경우 빨간색 ❌ 표시됨 → 클릭하여 로그 확인
3. **수동 실행**: Actions → "Generate Daily Content" → **"Run workflow"** → **"Run workflow"** 클릭

### "빌드 실패 알림이 왔어요"
1. Issues 탭에서 자동 생성된 Issue 확인
2. 대부분 API 키 만료가 원인 → Settings → Secrets에서 키 갱신

### "PAT 토큰이 만료됐어요"
1. [GitHub 토큰 페이지](https://github.com/settings/tokens)에서 만료 확인
2. 새 토큰 생성 후 Secrets의 `PAT_TOKEN` 값을 업데이트

### "사이트가 안 열려요"
1. Cloudflare Pages 대시보드에서 배포 상태 확인
2. 최근 배포가 실패한 경우 이전 버전으로 자동 롤백됨

---

## 💰 비용 요약

| 항목 | 비용 | 비고 |
|---|---|---|
| 호스팅 (Cloudflare Pages) | **무료** | 무제한 대역폭 |
| AI 텍스트 생성 (Gemini) | **무료** | 1,000건/일 |
| AI 백업 (Groq) | **무료** | 1,000건/일 |
| 이미지 (Unsplash) | **무료** | 50건/시간 |
| CI/CD (GitHub Actions) | **무료** | Public 레포 |
| 도메인 (.com) | **연 ~13,000원** | Cloudflare Registrar |
| **합계** | **연 ~13,000원** | 도메인만 유료 |

---

## 💡 수익화 참고

### 구글 애드센스 자격 요건
- 커스텀 도메인 필수
- 최소 15-30개 오리지널 포스트
- 개인정보처리방침, 소개, 문의 페이지 (이미 포함됨 ✅)
- 심사 기간: 보통 2-4주

### 현실적인 수익 기대치
- **100 방문/일**: 월 2,000-5,000원
- **300 방문/일**: 월 10,000-30,000원
- **1,000 방문/일**: 월 50,000-150,000원
- 의미 있는 수익까지 보통 **6-12개월** 소요

### ⚠️ 주의사항
- 재테크/경제는 구글이 가장 엄격하게 심사하는 **YMYL**(Your Money Your Life) 분야입니다
- AI 생성 콘텐츠는 반드시 검토 후 발행하세요. 사실 오류가 있으면 신뢰도가 하락합니다
- 매일 3편은 공격적인 빈도입니다. "Made for AdSense" 의심을 받지 않도록 콘텐츠 품질에 신경 쓰세요

---

## 🛠️ 기술 스택

- **프레임워크**: [Astro 5](https://astro.build/) (정적 사이트 생성)
- **호스팅**: [Cloudflare Pages](https://pages.cloudflare.com/) (무료)
- **AI**: Google Gemini + Groq (무료 API)
- **이미지**: Unsplash API (무료)
- **자동화**: GitHub Actions (무료)
- **언어**: TypeScript strict mode
