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
