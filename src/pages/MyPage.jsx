// 이 파일이 하는 일: 내 정보 화면. 2단계에서 로그인, 11단계에서 포인트·배지·내 맛집 지도를 넣는다.
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { t } from '../i18n/index.js'

export default function MyPage() {
  return (
    <>
      <PageHeader title={t('me.title')} />
      <EmptyState text={t('me.notSignedIn')} />
    </>
  )
}
