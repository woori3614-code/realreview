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
