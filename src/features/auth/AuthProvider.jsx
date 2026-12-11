// 이 파일이 하는 일: 로그인 상태, 내 프로필, 내 동의 기록을 앱 전체에 나눠 준다.
// 화면에서는 useAuth()로 꺼내 쓴다.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured } from '../../services/supabase.js'
import { getSession, onAuthChange } from '../../services/auth.js'
import { fetchMyConsents, fetchMyProfile } from '../../services/profiles.js'
import { CONSENT_VERSION, signupConsents } from '../../config/consents.js'
import { AuthContext } from './authContext.js'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [consents, setConsents] = useState([])
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const loadUserData = useCallback(async (nextSession) => {
    setSession(nextSession)
    if (!nextSession) {
      setProfile(null)
      setConsents([])
      setLoading(false)
      return
    }
    // 프로필·동의를 다 불러올 때까지 loading으로 둬, 기존 회원이 동의 화면으로 잘못 가지 않게 한다.
    setLoading(true)
    const userId = nextSession.user.id
    try {
      const [nextProfile, nextConsents] = await Promise.all([
        fetchMyProfile(userId),
        fetchMyConsents(userId),
      ])
      setProfile(nextProfile)
      setConsents(nextConsents)
    } catch (error) {
      console.error(error)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    getSession().then(loadUserData)
    return onAuthChange(loadUserData)
  }, [loadUserData])

  const value = useMemo(() => {
    const agreed = new Set(
      consents.filter((c) => c.version === CONSENT_VERSION).map((c) => c.consent_type),
    )
    const needsConsent = signupConsents.some((c) => c.required && !agreed.has(c.type))
    return {
      session,
      user: session?.user ?? null,
      profile,
      agreedConsents: agreed,
      loading,
      needsConsent: Boolean(session) && needsConsent,
      needsProfile: Boolean(session) && !needsConsent && !profile?.nickname,
      refresh: () => loadUserData(session),
    }
  }, [session, profile, consents, loading, loadUserData])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
