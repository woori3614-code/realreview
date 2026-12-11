// 이 파일이 하는 일: 모든 화면의 공통 틀. 위쪽은 각 화면 내용, 아래쪽은 하단 탭.
// 화면 폭은 390px 모바일 기준(전달서 4장)이며, 큰 화면에서는 가운데 정렬한다.
import { Outlet } from 'react-router-dom'
import BottomTabBar from './BottomTabBar.jsx'
import { isSupabaseConfigured } from '../services/supabase.js'
import { t } from '../i18n/index.js'

export default function AppLayout() {
  return (
    <div className="app-shell">
      {!isSupabaseConfigured && <div className="notice-bar">{t('system.supabaseMissing')}</div>}
      <main className="app-content">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  )
}
