// 이 파일이 하는 일: 내 정보 화면. 로그인 전에는 로그인 버튼, 로그인 뒤에는 내 프로필 요약.
// 11단계에서 포인트·배지·내 맛집 지도를 넣는다(전달서 8장).
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { signOut } from '../services/auth.js'
import { t } from '../i18n/index.js'

export default function MyPage() {
  const { user, profile } = useAuth()

  if (!user) {
    return (
      <>
        <PageHeader title={t('me.title')} />
        <EmptyState text={t('me.notSignedIn')} />
        <Link className="button-primary" to="/login">{t('me.signIn')}</Link>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t('me.title')} />
      <section className="card">
        <strong className="card-title">{profile?.nickname}</strong>
        <p className="card-line">
          {t('me.region')}: {profile?.region_sido} {profile?.region_sigungu}
        </p>
        {/* 신뢰 점수는 서버에서만 계산한다(전달서 7장). 9단계 전까지는 항상 '아직 없음' */}
        <p className="card-line">{t('me.trustNone')}</p>
      </section>
      <button className="button-text" onClick={signOut}>{t('me.signOut')}</button>
    </>
  )
}
