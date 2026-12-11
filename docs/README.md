# 리얼후기 실행·배포 방법

결제·위치로 인증된 후기와 작성자 신뢰 점수로 정확한 구매 정보를 주는 모바일 웹앱(PWA)이다. 명세는 "리얼후기 앱 개발 전달서"를 따른다.

## 기술 스택
React + Vite(PWA), Supabase(서울 리전), Vercel + GitHub.

## 내 컴퓨터에서 실행
1. Node.js 20 이상을 설치한다.
2. 저장소 폴더에서 `npm install`
3. `.env.example`을 복사해 `.env`를 만들고 값을 넣는다.
4. `npm run dev` → 화면에 나온 주소(보통 http://localhost:5173)를 연다.

## 배포
GitHub의 main 브랜치에 올라가면 Vercel이 자동으로 배포한다. 배포할 때마다 `docs/CHANGELOG.md`에 한 줄을 추가한다.

## 환경변수
| 이름 | 어디서 가져오나 | 넣는 곳 |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase > Project Settings > API > Project URL | `.env`, Vercel |
| `VITE_SUPABASE_ANON_KEY` | Supabase > Project Settings > API > anon public 키 | `.env`, Vercel |

외부 AI·OCR 키는 화면 쪽 환경변수에 넣지 않고 Supabase Edge Function의 Secrets에만 넣는다.

| Edge Function Secret | 쓰는 곳 |
|---|---|
| `KAKAO_REST_API_KEY` | `place-search` (장소 검색) |
| `ANTHROPIC_API_KEY` | `receipt-verify` (영수증 읽기), `feature-hints` (특징 힌트) |

## 분야 데이터 바꾸기
'카테고리별 등록 정보' 시트가 바뀌면 `supabase/seed/categories.tsv`를 고친 뒤
`python3 scripts/generate_category_seed.py supabase/seed/categories.tsv > supabase/migrations/0003_seed_categories.sql`
로 SQL을 다시 만들어 SQL Editor에서 실행한다.

## 폴더 구조
전달서 2장의 고정 구조를 따른다.
```
src/pages        화면 하나당 파일 하나
src/components   여러 화면에서 쓰는 조각
src/features     기능별 로직(auth, capture, verification, review, evaluation, score, search, moderation)
src/services     외부 서비스 연결만
src/config       임시값·설정(settings.js)
src/i18n         화면 문구(ko.json)
supabase/migrations  DB 변경 SQL(번호 순서)
supabase/functions   Edge Functions
docs             이 문서들
```
