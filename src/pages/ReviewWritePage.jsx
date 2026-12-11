// 이 파일이 하는 일: 후기 작성 화면. 지금은 앱 카메라 시험 버튼만 있다.
// 5~6단계에서 인증, 분야 템플릿, 장점·단점 입력을 넣는다(전달서 7장·8장).
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { t } from '../i18n/index.js'

export default function ReviewWritePage() {
  return (
    <>
      <PageHeader title={t('write.title')} />
      <EmptyState text={t('write.comingSoon')} />
      <Link className="button-primary" to="/capture">{t('write.tryCamera')}</Link>
    </>
  )
}
