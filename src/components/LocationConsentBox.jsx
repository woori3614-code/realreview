// 이 파일이 하는 일: 위치를 쓰기 직전에 위치정보 이용 동의를 받는 상자.
// 전달서 9장: 위치를 쓰기 전에 별도 동의를 받고 동의 시각을 저장한다.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { saveConsents } from '../services/profiles.js'
import { CONSENT_VERSION } from '../config/consents.js'
import { t } from '../i18n/index.js'

export default function LocationConsentBox({ userId, onAgreed }) {
  const [busy, setBusy] = useState(false)

  async function handleAgree() {
    setBusy(true)
    try {
      await saveConsents(userId, ['location'], CONSENT_VERSION)
      await onAgreed()
    } catch (error) {
      console.error(error)
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <strong className="card-title">{t('capture.locationTitle')}</strong>
      <p className="card-line">{t('capture.locationBody')}</p>
      <Link className="consent-view" to="/policy/location">{t('consent.view')}</Link>
      <button className="button-primary" onClick={handleAgree} disabled={busy}>{t('capture.locationAgree')}</button>
    </section>
  )
}
