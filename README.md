# 문화생활 메이트

뭘 볼지 고민부터 후기까지, 나만의 문화생활 메이트.

- **프론트엔드:** Next.js (App Router) · Tailwind CSS · 모바일 웹앱
- **백엔드:** Next.js API Routes (`app/api/*`): 추천 · 첫 관람 가이드 · 후기 카드 · 공연 정보
- **데이터베이스:** Supabase (로그인 · PostgreSQL · 티켓 사진 저장소)
- **AI:** Google Gemini API (맞춤 추천, 하루 코스, 첫 관람 가이드, 티켓 사진 인식·후기 문구)
- **외부 API:** KOPIS 공연예술통합전산망 Open API (공연 목록·상세)
- **배포:** Vercel

## 기능

| 탭 | 기능 |
|---|---|
| 온보딩 | 좋아하는 장르(최대 3개) · 지역 설정 |
| 홈 | 기분·예산·동행·날짜 → AI 공연 추천 3개 + 하루 코스, 이달의 공연(제휴 할인), 곧 개막하는 공연 |
| 탐색 | 공연 검색 · 장르/지역/상태 필터 → 공연 상세 (찜, 티켓 오픈 알림, 일정 추가, AI 첫 관람 가이드, 예매처 링크) |
| 일정 | 관람 캘린더(D-day), 티켓 오픈 알림 목록 |
| 기록 | 티켓 사진 + 한 줄 감상 → AI 후기 카드 → 이미지 저장·공유, 내 카드 모음 |
| 커뮤니티 | 후기·질문·정보·동행 게시판 |
| 마이 | 프로필, 취향 수정, 찜 목록, (관리자) 피드백 관리 |
| 모든 화면 | 오른쪽 아래 **피드백** 버튼 → 만족도·의견 수집 → `/admin/feedback`에서 통계·CSV |

API 키가 없을 때도 앱은 돌아가요. KOPIS 키가 없으면 [샘플] 공연을, Gemini 키가 없으면 기본 추천·문구를 보여 줍니다.

## 배포 순서

### 1. Supabase (데이터베이스 · 로그인)
1. https://supabase.com 가입 → **New project** (Region: Northeast Asia (Seoul))
2. 왼쪽 **SQL Editor** → `supabase/schema.sql` 내용 전체 붙여넣기 → **Run**
   - 맨 아래 관리자 이메일을 내 가입 이메일로 바꾸고 실행
3. **Authentication → Sign In / Providers → Email** 에서 **Confirm email 끄기** (테스트할 때 메일 인증 없이 바로 가입)
4. **Project Settings → API** (또는 상단 **Connect**)에서 `Project URL`, `anon`(publishable) 키 복사

### 2. Gemini API 키
https://aistudio.google.com → **Get API key** → **Create API key** → 복사

### 3. KOPIS API 키
https://www.kopis.or.kr → 회원가입 → **오픈API → 인증키 신청** → 발급된 서비스키 복사

### 4. GitHub에 코드 올리기
1. https://github.com → **New repository** (이름 예: `culture-mate`, Private 가능) → Create
2. **uploading an existing file** 클릭 → 이 폴더 안의 파일·폴더를 전부 끌어다 놓기 → **Commit changes**

### 5. Vercel 배포
1. https://vercel.com → GitHub로 로그인 → **Add New → Project** → 방금 만든 저장소 **Import**
2. **Environment Variables**에 4개 입력 (`.env.example` 참고)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `KOPIS_API_KEY`
3. **Deploy** → 나온 주소(`https://○○○.vercel.app`)가 배포 링크
4. 키를 나중에 바꾸면 Vercel **Settings → Environment Variables** 수정 후 **Deployments → Redeploy**

### 6. 이달의 공연(제휴 할인) 넣기
Supabase **Table Editor → deals** 에서 **Insert row**: `title`, `discount`(예: `학생 30% 할인`), `perf_id`(KOPIS 공연 ID, 예: `PF123456`), `poster`, `venue`

## 내 컴퓨터에서 실행 (선택)
```bash
npm install
cp .env.example .env.local   # 키 채우기
npm run dev                  # http://localhost:3000
```

공연 정보 출처: 공연예술통합전산망(KOPIS)
