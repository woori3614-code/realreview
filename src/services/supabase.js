// 이 파일이 하는 일: Supabase 연결을 한 번만 만들어 앱 전체에 나눠 준다.
// 전달서 4장: 외부 서비스는 services 폴더에서만 부른다. 키는 .env / Vercel 환경변수에서 읽는다.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// 환경변수가 아직 없으면 null을 돌려준다. 화면은 이 경우 안내 문구를 보여준다.
export const isSupabaseConfigured = Boolean(url && anonKey)
export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null
