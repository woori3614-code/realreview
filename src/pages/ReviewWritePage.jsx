// 이 파일이 하는 일: 후기 작성 화면. 지금은 빈 틀이다.
// 4~6단계에서 앱 카메라 촬영, 인증, 분야 템플릿을 넣는다(전달서 7장·8장).
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { t } from '../i18n/index.js'

export default function ReviewWritePage() {
  return (
    <>
      <PageHeader title={t('write.title')} />
      <EmptyState text={t('write.comingSoon')} />
    </>
  )
}
