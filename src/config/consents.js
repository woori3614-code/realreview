// 이 파일이 하는 일: 가입 때 받는 동의 항목 목록과 약관 버전.
// 약관 문구는 법률 상담 뒤 확정한다(전달서 9장). 버전을 바꾸면 다시 동의를 받는다.
export const CONSENT_VERSION = '2026-12-draft'

// required: 필수 동의. location은 위치를 쓰기 전에 별도로 받는다(전달서 9장).
export const signupConsents = [
  { type: 'age14', required: true },
  { type: 'terms', required: true, policy: 'terms' },
  { type: 'privacy', required: true, policy: 'privacy' },
  { type: 'location', required: false, policy: 'location' },
  { type: 'marketing', required: false },
]
