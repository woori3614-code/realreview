// 이 파일이 하는 일: 대상(가게)에서 방문 인증 또는 결제(영수증) 인증을 하는 화면.
// 순서: 인증 종류 고르기 → 앱 카메라 촬영 → 서버 판정 → 결과(동행자 태그).
// 전달서 7장 인증 규칙, 10장 5단계. 분야가 허용한 인증 종류만 보여준다.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import CameraCapture from '../components/CameraCapture.jsx'
import LocationConsentBox from '../components/LocationConsentBox.jsx'
import VerificationResult from '../components/VerificationResult.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { fetchTarget } from '../services/targets.js'
import { fetchCategory } from '../services/categories.js'
import { verifyReceipt, verifyVisit } from '../services/verifications.js'
import { t } from '../i18n/index.js'

export default function VerifyPage() {
  const { targetId } = useParams()
  const navigate = useNavigate()
  const { user, agreedConsents, refresh } = useAuth()
  const [target, setTarget] = useState(null)
  const [allowed, setAllowed] = useState([])
  const [type, setType] = useState(null) // 'visit' | 'receipt'
  const [partySize, setPartySize] = useState(1)
  const [result, setResult] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchTarget(targetId).then(async (found) => {
      setTarget(found)
      const category = found && (await fetchCategory(found.category_id))
      setAllowed(category?.allowed_verifications ?? [])
    })
  }, [targetId])

  if (!user) {
    return (
      <>
        <PageHeader title={t('verify.title')} />
        <Link className="button-primary" to="/login">{t('me.signIn')}</Link>
      </>
    )
  }
  if (!agreedConsents.has('location')) {
    return (
      <>
        <PageHeader title={t('verify.title')} />
        <LocationConsentBox userId={user.id} onAgreed={refresh} />
      </>
    )
  }
  if (!target) return <PageHeader title={t('verify.title')} />

  async function handleSaved(capture) {
    setMessage(t('verify.checking'))
    try {
      const verification = type === 'visit'
        ? await verifyVisit(capture.id, target.id)
        : await verifyReceipt(capture.id, target.id, partySize)
      setResult(verification)
      setMessage('')
    } catch (error) {
      console.error(error)
      setMessage(`${t('verify.error')} (${error.message})`)
    }
  }

  function reset() {
    setResult(null)
    setMessage('')
  }

  return (
    <>
      <PageHeader title={`${target.name} ${t('verify.title')}`} />
      {result ? (
        <VerificationResult verification={result} onRetry={reset} onDone={() => navigate(`/targets/${target.id}`)} />
      ) : !type ? (
        <div className="choice-list">
          <p className="form-hint">{t('verify.chooseType')}</p>
          {allowed.includes('visit') && (
            <button className="choice" onClick={() => setType('visit')}>
              <strong>{t('verify.visit')}</strong>
              <span>{t('verify.visitDesc')}</span>
            </button>
          )}
          {allowed.includes('receipt') && (
            <button className="choice" onClick={() => setType('receipt')}>
              <strong>{t('verify.receipt')}</strong>
              <span>{t('verify.receiptDesc')}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="form-hint">{type === 'visit' ? t('verify.visitGuide') : t('verify.receiptGuide')}</p>
          {type === 'receipt' && (
            <label className="field">
              <span>{t('verify.partySize')}</span>
              <input type="number" min={1} max={50} value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))} />
            </label>
          )}
          <CameraCapture userId={user.id} purpose="verification" targetId={target.id} onSaved={handleSaved} />
        </>
      )}
      {message && <p className="form-message">{message}</p>}
    </>
  )
}
