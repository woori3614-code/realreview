// 이 파일이 하는 일: 알림 화면. 평가 요청·후기 영향 알림이 나중에 여기에 모인다(전달서 8장).
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { t } from '../i18n/index.js'

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title={t('notifications.title')} />
      <EmptyState text={t('notifications.empty')} />
    </>
  )
}
