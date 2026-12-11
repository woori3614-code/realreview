// 이 파일이 하는 일: 인증 요청. 방문 인증은 DB 함수(verify_visit), 결제 인증은 Edge Function(receipt-verify).
// 판정은 모두 서버가 한다(전달서 7장: 사람 검수 없이 자동 판정, 화면에서 계산하지 않음).
import { supabase } from './supabase.js'

export async function verifyVisit(captureId, targetId) {
  const { data, error } = await supabase.rpc('verify_visit', { p_capture_id: captureId, p_target_id: targetId })
  if (error) throw error
  return data
}

export async function verifyReceipt(captureId, targetId, partySize) {
  const { data, error } = await supabase.functions.invoke('receipt-verify', {
    body: { captureId, targetId, partySize },
  })
  if (error) {
    let detail = error.message
    try {
      detail = (await error.context.json()).error ?? detail
    } catch {
      // 본문이 JSON이 아니면 기본 메시지
    }
    throw new Error(detail)
  }
  return data.verification
}

export async function tagCompanions(verificationId, nicknames) {
  const { data, error } = await supabase.rpc('tag_companions', {
    p_verification_id: verificationId,
    p_nicknames: nicknames,
  })
  if (error) throw error
  return data
}
