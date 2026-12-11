// 이 파일이 하는 일: 주소(URL)와 화면을 연결한다.
// 하단 탭 5개(전달서 8장): 홈 · 검색 · 작성(+) · 알림 · 내 정보. 그 밖에 로그인·동의·프로필·약관, 대상 등록·대상 페이지, 앱 카메라, 인증, 후기 쓰기.
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import AuthProvider from './features/auth/AuthProvider.jsx'
import SignupGate from './features/auth/SignupGate.jsx'
import FeedPage from './pages/FeedPage.jsx'
import SearchPage from './pages/SearchPage.jsx'
import ReviewWritePage from './pages/ReviewWritePage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import MyPage from './pages/MyPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ConsentPage from './pages/ConsentPage.jsx'
import ProfileSetupPage from './pages/ProfileSetupPage.jsx'
import PolicyPage from './pages/PolicyPage.jsx'
import TargetRegisterPage from './pages/TargetRegisterPage.jsx'
import TargetPage from './pages/TargetPage.jsx'
import CapturePage from './pages/CapturePage.jsx'
import VerifyPage from './pages/VerifyPage.jsx'
import ReviewEditorPage from './pages/ReviewEditorPage.jsx'

export default function App() {
  return (
    <AuthProvider>
      <SignupGate>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<FeedPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/write" element={<ReviewWritePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/me" element={<MyPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/consent" element={<ConsentPage />} />
            <Route path="/profile-setup" element={<ProfileSetupPage />} />
            <Route path="/policy/:policyKey" element={<PolicyPage />} />
            <Route path="/targets/new" element={<TargetRegisterPage />} />
            <Route path="/targets/:targetId" element={<TargetPage />} />
            <Route path="/targets/:targetId/verify" element={<VerifyPage />} />
            <Route path="/targets/:targetId/review" element={<ReviewEditorPage />} />
            <Route path="/capture" element={<CapturePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </SignupGate>
    </AuthProvider>
  )
}
