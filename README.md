# 🗂️ 코테 아카이브

**유형별로 차곡차곡 쌓는 나만의 알고리즘 패턴 노트**

코딩테스트 문제와 풀이를 한곳에 모아 두는 웹 앱입니다. 문제를 등록하면 AI(Google Gemini)가 유형을 분류하고, 저장한 풀이는 복잡도 표와 단계별 흐름으로 리뷰해 줍니다.

🔗 **[cotearchive.shop](https://cotearchive.shop/)** — 가입하지 않아도 게스트 모드로 바로 써 볼 수 있어요. AI 기능은 로그인 후 사용할 수 있습니다.

![홈 화면 — 유형 카드와 문제 목록](docs/images/home.png)

## 주요 기능

- **AI 유형 분류** — 문제 내용을 읽고 6가지 유형 중 하나로 분류하고 이유를 한 문장으로 알려 줍니다. 직접 고를 수도 있어요.
- **AI 코드 리뷰** — 핵심 알고리즘, 시간·공간 복잡도, 단계별 흐름, 잘한 점, 개선 아이디어를 정리합니다.
- **풀이 비교** — 한 문제에 내 풀이와 참고한 다른 사람 풀이를 여러 개 저장할 수 있습니다.
- **메모** — 배운 점을 코드 블록과 함께 남깁니다.
- **서식 편집기** — 굵게, 색상, 정렬, 표를 지원하고 엑셀 표 붙여넣기도 인식합니다.
- **필터** — 유형, 난이도(Lv.0–5), 소분류로 골라 봅니다.
- **게스트 모드 → 계정 동기화** — 게스트로 저장한 문제는 로그인하면 계정으로 자동으로 옮겨집니다.
- **라이트·다크 모드, 모바일 화면** 지원

### 문제 유형

| 유형 | 비고 |
| --- | --- |
| DFS · BFS · 백트래킹 | |
| 분할 정복 | |
| 이진 탐색 | |
| 그리디 | |
| 다이나믹 프로그래밍 | |
| 기타 | 해시, 스택·큐, 정렬, 힙, 완전탐색, 그래프, 기타로 세분화 |

## 화면

### AI 코드 리뷰

![AI 코드 리뷰 — 복잡도 표, 단계별 흐름, 잘한 점과 개선 아이디어](docs/images/review.png)

### 문제 상세와 풀이 작성

![문제 상세 — AI 분류 이유와 풀이 작성 영역](docs/images/detail.png)

### 문제 등록

![문제 등록 창 — 서식 편집기, 난이도, 유형 선택](docs/images/add.png)

### 다크 모드 · 모바일

<p>
  <img src="docs/images/home-dark.png" alt="다크 모드 홈 화면" width="70%" />
  <img src="docs/images/mobile.png" alt="모바일 홈 화면" width="22%" />
</p>

> 스크린샷에서 다른 사람의 이름과 일부 문제는 제외했습니다.

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| 프론트엔드 | React 18, Vite 5, lucide-react |
| 인증 · DB | Supabase (Auth, Postgres, Row Level Security) |
| AI | Google Gemini 2.5 Flash |
| 서버 · 배포 | Vercel (Serverless Functions) |

```mermaid
flowchart LR
  B[브라우저] -->|로그인 · 문제 저장| S[(Supabase)]
  B -->|POST /api/ai| V[Vercel Function]
  V -->|API 키는 서버에만 보관| G[Gemini API]
  B -.->|게스트 모드| L[localStorage]
```

## 시작하기

Node.js 18 이상, [Supabase](https://supabase.com) 프로젝트, [Gemini API 키](https://aistudio.google.com/apikey)가 필요합니다.

1. 저장소를 받고 패키지를 설치합니다.

   ```bash
   git clone https://github.com/square033/cote-archive.git
   cd cote-archive
   npm install
   ```

2. Supabase 대시보드의 SQL Editor에서 [`supabase-setup.sql`](supabase-setup.sql)을 실행합니다. 테이블과 함께 본인 데이터만 읽고 쓸 수 있는 RLS 정책이 만들어집니다. 이어서 [`supabase-ai-limit.sql`](supabase-ai-limit.sql)을 실행해 AI 사용량 제한을 켭니다.

3. 프로젝트 루트에 `.env` 파일을 만듭니다.

   ```bash
   VITE_SUPABASE_URL=https://<your-project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-key>
   GEMINI_API_KEY=<your-gemini-api-key>
   ```

   `.env`는 커밋하지 마세요. `GEMINI_API_KEY`에는 `VITE_` 접두사를 붙이면 안 됩니다. 붙이면 브라우저 코드에 키가 노출됩니다.

4. 개발 서버를 실행합니다.

   ```bash
   npm run dev        # 화면만 확인 (AI 기능 제외)
   npx vercel dev     # /api/ai까지 함께 실행
   ```

Vercel에 배포할 때는 같은 환경변수 세 개를 프로젝트 설정에 등록하세요.

## AI 사용량 제한

`/api/ai`는 로그인한 사용자의 문제 분류와 코드 리뷰 요청만 처리합니다.

| 대상 | 1분 | 24시간 |
| --- | --- | --- |
| 사용자 1명 | 5회 | 30회 |
| 서비스 전체 | 10회 | 200회 |

한도는 [`supabase-ai-limit.sql`](supabase-ai-limit.sql)에서 바꿀 수 있습니다. 이 SQL을 실행하지 않으면 서버 인스턴스별 메모리로만 횟수를 세므로 제한이 느슨해집니다.

## 폴더 구조

```text
├── api/
│   ├── ai.js             # 로그인 확인, 사용량 제한, Gemini 호출
│   └── _tasks.js         # 허용된 AI 작업과 프롬프트
├── src/
│   ├── App.jsx           # 홈, 문제 상세, 등록 창, AI 리뷰
│   ├── AuthScreen.jsx    # 로그인 · 회원가입
│   ├── CategoryIcon.jsx  # 유형별 텍스처 아이콘
│   ├── theme.js          # 라이트 · 다크 전환
│   ├── index.css         # 색상 토큰
│   └── supabase.js       # Supabase 클라이언트
├── docs/images/          # README 스크린샷
├── supabase-setup.sql    # 테이블 · RLS 정책
└── supabase-ai-limit.sql # AI 사용량 제한
```
