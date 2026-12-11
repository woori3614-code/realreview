// 이 파일이 하는 일: 로그인·로그아웃과 문자 인증 코드 요청·확인.
// 전달서 4장: 외부 서비스(Supabase Auth)는 services 폴더에서만 부른다.
// 출시 전에 본인인증(포트원 등)을 붙일 때도 이 파일과 features/auth만 고친다.
import { supabase } from './supabase.js'

export async function sendPhoneCode(phone) {
  const { error } = await supabase.auth.signInWithOtp({ phone })
  if (error) throw error
}

export async function verifyPhoneCode(phone, code) {
  const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: 'sms' })
  if (error) throw error
  return data.session
}

export async function signOut() {
  await supabase.auth.signOut()
}

export async function getSession() {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}
