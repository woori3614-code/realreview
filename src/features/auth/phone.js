// 이 파일이 하는 일: 사용자가 입력한 한국 휴대폰 번호를 국제 형식(+8210...)으로 바꾼다.
// Supabase 문자 인증은 국제 형식 번호만 받는다.

// '010-1234-5678', '01012345678', '+82 10 1234 5678' → '+821012345678'. 잘못된 번호면 null.
export function toInternationalPhone(input) {
  const digits = String(input).replace(/\D/g, '')
  let national = digits
  if (digits.startsWith('82')) national = '0' + digits.slice(2)
  if (!/^01[016789]\d{7,8}$/.test(national)) return null
  return '+82' + national.slice(1)
}
