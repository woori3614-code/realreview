# 전달서 규칙 구현 위치

전달서의 규칙이 어느 파일에 구현됐는지 정리한 표다.

| 전달서 조항 | 규칙 | 구현 파일 |
|---|---|---|
| 2장 폴더 구조 | 고정 폴더 구조 | 저장소 전체 |
| 3장 원칙 | 화면 문구는 다국어 문자열로 분리 | `src/i18n/index.js`, `src/i18n/ko.json` |
| 4장 기술 스택 | 외부 서비스는 services 폴더에서만 호출 | `src/services/supabase.js` |
| 8장 화면 목록 | 하단 탭: 홈 · 검색 · 작성(+) · 알림 · 내 정보 | `src/components/BottomTabBar.jsx`, `src/App.jsx` |
| 8장 화면 목록 | 색(틸·주황·배경), Noto Sans KR | `src/index.css`, `index.html` |
| 11장 미정 값 | 임시값을 한곳에 모음 | `src/config/settings.js` |
| 10장 2단계 | 휴대폰 문자 인증 로그인 | `src/services/auth.js`, `src/pages/LoginPage.jsx`, `src/features/auth/phone.js` |
| 9장 위치정보 | 위치 동의를 별도 항목으로 받고 동의 시각 저장 | `src/pages/ConsentPage.jsx`, `src/config/consents.js`, `consents` 테이블 |
| 7장 신뢰 점수 | 점수·제재 단계는 사용자가 못 고침(서버만) | `0001_profiles_and_consents.sql` 열 권한 |
| 7장 현지인·여행 중 | 거주 시·군·구 저장 | `src/pages/ProfileSetupPage.jsx`, `profiles.region_sigungu` |
| 1장 주의점 | RLS 안에서 profiles 재조회 금지(42P17) | `0001_profiles_and_consents.sql` |
| 3장 원칙 | 분야 템플릿을 데이터로 관리 | `categories` 테이블, `supabase/seed/categories.tsv`, `scripts/generate_category_seed.py` |
| 9장 법률 | '필요' 15개 분야는 열지 않음 | `0003_seed_categories.sql`의 is_open |
| 3장 평가 사슬 | 가게·브랜드 계정은 대상 등록 불가 | `0002_categories_and_targets.sql` targets_insert_general |
| 4장 지도 | 지도 모듈 교체 가능, 키는 Edge Function에만 | `supabase/functions/place-search/index.ts`, `src/services/maps.js` |
| 10장 3단계 | 장소 검색으로 대상 등록, 같은 장소 중복 방지 | `src/pages/TargetRegisterPage.jsx`, `src/services/targets.js` |
| 7장 인증 | 앱 카메라로만 촬영, 갤러리 업로드 없음 | `src/features/capture/useCamera.js`, `src/components/CameraCapture.jsx` (파일 입력 없음) |
| 7장 인증 | 촬영 시각은 서버 시각 | `0004_captures.sql` check_capture_file 트리거, recorded_at 열 권한 |
| 7장 인증 | 촬영 순간 좌표·정확도 저장 | `src/components/CameraCapture.jsx`, `src/services/location.js` |
| 9장 위치정보 | 위치 쓰기 직전 별도 동의 | `src/components/LocationConsentBox.jsx` |
| 7장 인증 | 방문 인증: 반경 200m(임시) | `0005_verifications.sql` verify_visit |
| 7장 인증 | 결제 인증: 상호·결제 시각 12시간·위치 | `supabase/functions/receipt-verify/index.ts` |
| 7장 인증 | 영수증 고유키 한 번만 | receipt-verify의 sha256, `verifications_receipt_key_once` 인덱스 |
| 7장 인증 | 동행자는 같은 영수증으로 결제 인증 | `0005_verifications.sql` tag_companions, `src/components/VerificationResult.jsx` |
| 7장 인증 | 이상 패턴은 표시만 | capture_anomaly_flags |
| 11장 미정 값 | 서버 임시값 한곳 | `app_settings` 테이블 |
| 7장 후기 작성 | 대상당 작성자 1명 후기 1개, 다시 방문은 이어 붙이기 | `reviews_one_per_target` 인덱스, create_review, add_review_followup |
| 7장 후기 작성 | 10일 이내·평가 없을 때만 수정 | update_review, `src/components/ReviewCard.jsx` |
| 7장 후기 작성 | 삭제는 본문만 숨김, 다시 쓰기 가능 | delete_review(소프트 삭제), 부분 unique 인덱스 |
| 7장 후기 작성 | AI 특징 힌트: 이름만, 쓴 항목 체크 | `supabase/functions/feature-hints`, `src/components/FeatureChips.jsx`, `src/features/review/featureMatch.js` |
| 7장 후기 작성 | 방문 시각·가격은 영수증, 웨이팅은 타이머 | create_review의 visit_info, `src/features/review/useWaitingTimer.js` |
| 7장 후기 작성 | 현지인·여행 중 표시 | create_review의 is_local |
| 3장 평가 사슬 | 가게·브랜드 계정은 후기 불가 | create_review의 account_type 확인 |
