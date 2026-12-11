// 이 파일이 하는 일: 로그인한 사람이 필수 동의나 닉네임 입력을 안 했으면 그 화면으로 보낸다.
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './authContext.js'

const openPaths = ['/login', '/consent', '/profile-setup', '/policy']

export default function SignupGate({ children }) {
  const { needsConsent, needsProfile, loading } = useAuth()
  const { pathname } = useLocation()
  if (loading || openPaths.some((p) => pathname.startsWith(p))) return children
  if (needsConsent) return <Navigate to="/consent" replace />
  if (needsProfile) return <Navigate to="/profile-setup" replace />
  return children
}
