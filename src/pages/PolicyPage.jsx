// 이 파일이 하는 일: 약관·개인정보 처리방침·위치기반서비스 약관·후기 운영 기준을 보여주는 화면.
// 전달서 9장: 최종 문구는 법률 상담 뒤 확정한다. 지금은 초안 안내만 보여준다.
// 문구가 확정되면 i18n 또는 DB에 넣고 이 화면에서 불러온다.
import { useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { t } from '../i18n/index.js'

export default function PolicyPage() {
  const { policyKey } = useParams()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title={t(`policy.titles.${policyKey}`)} />
      <p className="form-hint">{t('policy.draftNotice')}</p>
      <button className="button-text" onClick={() => navigate(-1)}>{t('policy.back')}</button>
    </>
  )
}
