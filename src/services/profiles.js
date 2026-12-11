// 이 파일이 하는 일: profiles, consents 테이블 읽기·쓰기.
// 컬럼 이름은 supabase/migrations/0001_profiles_and_consents.sql 과 같아야 한다.
import { supabase } from './supabase.js'

export async function fetchMyProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nickname, phone_verified_at, account_type, country, region_sido, region_sigungu, language, trust_score')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateMyProfile(userId, fields) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', userId)
  if (error) throw error
}

// 철회하지 않은 동의 종류 목록과 버전
export async function fetchMyConsents(userId) {
  const { data, error } = await supabase
    .from('consents')
    .select('consent_type, version')
    .eq('user_id', userId)
    .is('withdrawn_at', null)
  if (error) throw error
  return data
}

// 동의 시각은 DB가 서버 시각으로 기록한다(전달서 9장: 동의 시각 저장).
export async function saveConsents(userId, types, version) {
  const rows = types.map((consentType) => ({ user_id: userId, consent_type: consentType, version }))
  const { error } = await supabase.from('consents').insert(rows)
  if (error) throw error
}
