// 이 파일이 하는 일: 화면 아래 고정된 탭 5개를 그린다.
// 전달서 8장: 홈 · 검색 · 작성(+) · 알림 · 내 정보. 가운데 작성 버튼은 강조한다.
import { NavLink } from 'react-router-dom'
import { t } from '../i18n/index.js'

const tabs = [
  { to: '/', key: 'feed', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { to: '/search', key: 'search', icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16l-4.3-4.3' },
  { to: '/write', key: 'write', icon: 'M12 5v14M5 12h14', primary: true },
  { to: '/notifications', key: 'notifications', icon: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zm4 4h4' },
  { to: '/me', key: 'me', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0' },
]

export default function BottomTabBar() {
  return (
    <nav className="tab-bar">
      {tabs.map((tab) => (
        <NavLink
          key={tab.key}
          to={tab.to}
          end={tab.to === '/'}
          className={({ isActive }) =>
            ['tab', isActive ? 'tab--active' : '', tab.primary ? 'tab--primary' : ''].join(' ')
          }
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={tab.icon} />
          </svg>
          <span>{t(`tabs.${tab.key}`)}</span>
        </NavLink>
      ))}
    </nav>
  )
}
