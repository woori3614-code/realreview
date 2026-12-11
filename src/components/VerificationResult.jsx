// 이 파일이 하는 일: 인증 결과(통과/실패 사유)와, 결제 인증이 통과하면 동행자 태그 칸을 보여준다.
// 전달서 7장: 결제자가 태그한 동행자는 같은 영수증으로 결제 인증을 받는다.
import { useState } from 'react'
import { tagCompanions } from '../services/verifications.js'
import { t } from '../i18n/index.js'

export default function VerificationResult({ verification, onRetry, onDone }) {
  const [names, setNames] = useState('')
  const [tagged, setTagged] = useState(null)
  const passed = verification.status === 'passed'
  const canTag = passed && verification.party_size > 1 && verification.ocr_result

  async function handleTag(event) {
    event.preventDefault()
    const list = names.split(',').map((n) => n.trim()).filter(Boolean)
    try {
      setTagged(await tagCompanions(verification.id, list))
    } catch (error) {
      console.error(error)
      setTagged(0)
    }
  }

  return (
    <section className="card">
      <strong className={`card-title ${passed ? 'text-trust' : 'text-caution'}`}>
        {passed ? t('verify.passed') : t('verify.failed')}
      </strong>
      {!passed && <p className="card-line">{t(`verify.reasons.${verification.fail_reason}`)}</p>}
      {verification.anomaly_flags?.length > 0 && <p className="card-line">{t('verify.anomaly')}</p>}

      {canTag && tagged === null && (
        <form className="form companion-form" onSubmit={handleTag}>
          <label className="field">
            <span>{t('verify.companionsTitle')}</span>
            <input placeholder={t('verify.companionsPlaceholder')} value={names} onChange={(e) => setNames(e.target.value)} />
            <small>{t('verify.companionsHint')}</small>
          </label>
          <button className="button-small" disabled={!names.trim()}>{t('verify.companionsSubmit')}</button>
        </form>
      )}
      {tagged !== null && <p className="card-line">{tagged}{t('verify.companionsDone')}</p>}

      {passed ? (
        <button className="button-primary" onClick={onDone}>{t('verify.backToTarget')}</button>
      ) : (
        <button className="button-primary" onClick={onRetry}>{t('verify.tryAgain')}</button>
      )}
    </section>
  )
}
