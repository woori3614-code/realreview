// 이 파일이 하는 일: 주소(URL)와 화면을 연결한다.
// 하단 탭 5개(전달서 8장): 홈 · 검색 · 작성(+) · 알림 · 내 정보.
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import FeedPage from './pages/FeedPage.jsx'
import SearchPage from './pages/SearchPage.jsx'
import ReviewWritePage from './pages/ReviewWritePage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import MyPage from './pages/MyPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<FeedPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/write" element={<ReviewWritePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/me" element={<MyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
