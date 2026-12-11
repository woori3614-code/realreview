// 이 파일이 하는 일: DB에 {"ko": "..."} 형태로 저장된 다국어 값을 지금 언어로 꺼낸다.
// 분야 이름·특징 항목처럼 데이터로 관리하는 문구에 쓴다(전달서 3장).
export function localized(value, language = 'ko') {
  if (!value) return ''
  if (typeof value === 'string') return value
  return value[language] ?? value.ko ?? ''
}
