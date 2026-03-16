# 📈 재테크 인사이트

AI가 매일 자동으로 재테크 콘텐츠를 생성하고, GitHub PR로 검토 후 발행하는 블로그 시스템입니다.

---

## 이 프로젝트가 뭔가요?

- 매일 아침 9시에 **AI가 자동으로 블로그 글 3편을 작성**합니다
- 작성된 글은 **GitHub Pull Request**로 보내집니다
- 내용을 확인한 뒤 **"Merge" 버튼만 누르면** 블로그에 자동 발행됩니다
- 수정이 필요하면 PR에서 바로 수정할 수 있습니다

**운영 비용**: 도메인만 연 ~1.3만원, 나머지 전부 무료

---

## 초기 설정 가이드 (1회만 하면 됩니다)

### 1단계: API 키 발급

아래 서비스에 가입하고 API 키를 발급받으세요.

| 서비스 | 가입 링크 | 용도 | 필수 여부 |
|--------|----------|------|----------|
| **Google AI Studio** | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | AI 글 생성 (무료) | ✅ 필수 |
| **Groq** | [console.groq.com/keys](https://console.groq.com/keys) | AI 글 생성 백업 (무료) | ⭐ 권장 |
| **Unsplash** | [unsplash.com/oauth/applications](https://unsplash.com/oauth/applications) | 블로그 이미지 (무료) | ⭐ 권장 |
| **Cloudflare** | [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) | 블로그 호스팅 | ✅ 필수 |

> 💡 **Groq과 Unsplash는 없어도 동작합니다.** Groq 없으면 Google AI만 사용하고, Unsplash 없으면 기본 이미지가 사용됩니다.

### 2단계: GitHub Personal Access Token (PAT) 만들기

1. [github.com/settings/tokens?type=beta](https://github.com/settings/tokens?type=beta) 로 이동
2. **"Generate new token"** 클릭
3. 이름: `jaetech-blog-pat` (아무 이름 OK)
4. 만료: **1년** (최대)
5. 권한(Permissions) 설정:
   - **Repository permissions**:
     - Contents: **Read and write**
     - Pull requests: **Read and write**
     - Issues: **Read and write**
6. **"Generate token"** 클릭 → 나오는 코드를 복사해두세요

> ⚠️ **이 코드는 한 번만 보입니다!** 반드시 복사해서 안전한 곳에 저장하세요.

### 3단계: GitHub Secrets 설정

1. 이 저장소(Repository) 페이지에서 **Settings** → **Secrets and variables** → **Actions** 클릭
2. **"New repository secret"** 버튼으로 아래 항목을 하나씩 추가:

| Secret 이름 | 값 | 설명 |
|-------------|---|------|
| `PAT_TOKEN` | 2단계에서 만든 토큰 | PR 생성에 필요 |
| `GEMINI_API_KEY` | Google AI Studio에서 발급 | AI 글 생성 |
| `GROQ_API_KEY` | Groq Console에서 발급 | AI 백업 (선택) |
| `UNSPLASH_ACCESS_KEY` | Unsplash에서 발급 | 블로그 이미지 (선택) |
| `CLOUDFLARE_API_TOKEN` | Cloudflare에서 발급 | 블로그 배포 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 대시보드에서 확인 | 블로그 배포 |

### 4단계: Cloudflare Pages 프로젝트 만들기

1. [dash.cloudflare.com](https://dash.cloudflare.com) 접속
2. **Workers & Pages** → **Create** → **Pages** → **Direct Upload**
3. 프로젝트 이름: `jaetech-blog`
4. 빈 프로젝트로 생성 (첫 배포는 GitHub Actions가 자동으로 해줍니다)

### 5단계: 커스텀 도메인 연결 (선택)

1. Cloudflare Pages 프로젝트 → **Custom domains** → **Set up a custom domain**
2. 구매한 도메인 입력 (예: `jaetech.com`)
3. DNS 설정을 따라 완료

---

## 매일 할 일 (5분이면 충분!)

### 1. 알림 확인
- 매일 아침 GitHub에서 이메일 알림이 옵니다
- 또는 [github.com](https://github.com) 접속 → 🔔 알림 아이콘 클릭

### 2. PR 확인하기
- **"📝 [자동 생성] 2026-03-17 콘텐츠 (3편)"** 같은 제목의 PR을 클릭
- **"Files changed"** 탭에서 생성된 글 내용을 확인

### 3. 발행하기
- 내용이 괜찮으면 → 페이지 하단의 초록색 **"Merge pull request"** 버튼 클릭
- 수정이 필요하면 → **"Files changed"** 에서 연필(✏️) 아이콘으로 수정 가능
- 발행하고 싶지 않으면 → **"Close pull request"** 클릭

> 💡 **Merge하면 자동으로 블로그에 배포됩니다!** 별도 작업 불필요.

---

## 설정 변경 방법

### 블로그 이름 변경
`config/blog-config.yml` 파일에서:
```yaml
blog:
  name: "재테크 인사이트"  # ← 여기를 원하는 이름으로 변경
```

### 카테고리/주제 변경
같은 파일에서 `categories` 섹션을 수정하세요.

### 발행 스케줄 변경
같은 파일에서 `schedule.rotation` 섹션을 수정하세요. 각 요일에 3개 카테고리가 할당됩니다.

---

## 문제 해결

### "오늘 PR이 안 왔어요"
1. 저장소 → **Actions** 탭 클릭
2. **"Generate Daily Content"** 워크플로 확인
3. 실패했다면 빨간 ❌ 표시 → 클릭하여 에러 로그 확인
4. 수동으로 실행하려면: **"Run workflow"** 버튼 클릭

### "빌드가 실패해요"
1. 저장소 → **Issues** 탭 확인 (자동으로 에러 Issue가 생성됩니다)
2. 대부분 API 키 만료가 원인 → Settings → Secrets에서 키 갱신

### "PAT 토큰이 만료됐어요"
1. [github.com/settings/tokens](https://github.com/settings/tokens) 에서 토큰 갱신
2. 새 토큰을 Settings → Secrets → `PAT_TOKEN`에 업데이트

---

## 비용 요약

| 항목 | 비용 | 비고 |
|------|------|------|
| Cloudflare Pages (호스팅) | **무료** | 무제한 대역폭 |
| Google AI Studio (글 생성) | **무료** | 1,000건/일 |
| Groq API (백업) | **무료** | 1,000건/일 |
| Unsplash (이미지) | **무료** | 50건/시간 |
| GitHub Actions (자동화) | **무료** | Public 레포 |
| 커스텀 도메인 | **연 ~1.3만원** | Cloudflare Registrar |
| **합계** | **연 ~1.3만원** | |

---

## 수익화 참고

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
- AI 생성 콘텐츠는 반드시 검토 후 발행하세요 — 사실 오류가 있으면 신뢰도가 하락합니다
- 매일 3편은 공격적인 빈도입니다 — "Made for AdSense" 의심을 받지 않도록 콘텐츠 품질에 신경 쓰세요

---

## 기술 스택

- **프레임워크**: [Astro](https://astro.build) (정적 사이트 생성)
- **호스팅**: [Cloudflare Pages](https://pages.cloudflare.com) (무료)
- **AI**: Google Gemini Flash-Lite → Groq → GitHub Models (3단계 폴백)
- **이미지**: [Unsplash](https://unsplash.com) API
- **자동화**: GitHub Actions (cron 스케줄)
- **배포**: PR Merge → 자동 빌드 → Cloudflare 배포
