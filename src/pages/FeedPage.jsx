// 이 파일이 하는 일: 홈 피드 화면. 지금은 빈 틀이다.
// 10단계에서 앱 정확도 띠, 탭(추천·팔로잉·내 주변·제품·맛집), 후기 카드를 넣는다(전달서 8장).
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { t } from '../i18n/index.js'

export default function FeedPage() {
  return (
    <>
      <PageHeader title={t('app.name')} />
      <EmptyState text={t('feed.empty')} />
    </>
  )
}
