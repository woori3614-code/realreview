// 이 파일이 하는 일: 앱 카메라 시험 화면(4단계 확인용). 촬영 → 저장 → 서버 시각·위치를 보여준다.
// 5단계부터는 인증 화면 안에서 CameraCapture를 쓴다.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import CameraCapture from '../components/CameraCapture.jsx'
import LocationConsentBox from '../components/LocationConsentBox.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { t } from '../i18n/index.js'

export default function CapturePage() {
  const { user, agreedConsents, refresh } = useAuth()
  const [saved, setSaved] = useState(null)

  if (!user) {
    return (
      <>
        <PageHeader title={t('capture.title')} />
        <p className="form-hint">{t('capture.needLogin')}</p>
        <Link className="button-primary" to="/login">{t('me.signIn')}</Link>
      </>
    )
  }

  if (!agreedConsents.has('location')) {
    return (
      <>
        <PageHeader title={t('capture.title')} />
        <LocationConsentBox userId={user.id} onAgreed={refresh} />
      </>
    )
  }

  if (saved) {
    return (
      <>
        <PageHeader title={t('capture.saved')} />
        <div className="camera-frame"><img src={saved.previewUrl} alt="" /></div>
        <section className="card">
          <p className="card-line">
            {t('capture.serverTime')}: {new Date(saved.capture.recorded_at).toLocaleString('ko-KR')}
          </p>
          <p className="card-line">
            {t('capture.location')}:{' '}
            {saved.capture.latitude != null
              ? `${saved.capture.latitude.toFixed(5)}, ${saved.capture.longitude.toFixed(5)} (${t('capture.accuracy')} ${Math.round(saved.capture.location_accuracy_m)}m)`
              : t('capture.locationMissing')}
          </p>
        </section>
        <button className="button-primary" onClick={() => setSaved(null)}>{t('capture.another')}</button>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t('capture.title')} />
      <CameraCapture
        userId={user.id}
        purpose="verification"
        onSaved={(capture, previewUrl) => setSaved({ capture, previewUrl })}
      />
    </>
  )
}
