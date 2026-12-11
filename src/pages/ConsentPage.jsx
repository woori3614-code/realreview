// 이 파일이 하는 일: 가입 때 약관·개인정보·위치 동의를 받는 화면.
// 전달서 9장: 위치정보는 별도 동의로 받고 동의 시각을 저장한다. 필수 동의 없이는 다음으로 못 간다.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { saveConsents } from '../services/profiles.js'
import { CONSENT_VERSION, signupConsents } from '../config/consents.js'
import { t } from '../i18n/index.js'

export default function ConsentPage() {
  const navigate = useNavigate()
  const { user, agreedConsents, refresh } = useAuth()
  const [checked, setChecked] = useState(() => new Set(agreedConsents))
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const allChecked = signupConsents.every((c) => checked.has(c.type))
  const requiredDone = signupConsents.every((c) => !c.required || checked.has(c.type))

  function toggle(type) {
    const next = new Set(checked)
    if (next.has(type)) next.delete(type)
    else next.add(type)
    setChecked(next)
  }

  function toggleAll() {
    setChecked(allChecked ? new Set() : new Set(signupConsents.map((c) => c.type)))
  }

  async function handleSubmit() {
    if (!user) return navigate('/login')
    setBusy(true)
    try {
      const newTypes = [...checked].filter((type) => !agreedConsents.has(type))
      if (newTypes.length) await saveConsents(user.id, newTypes, CONSENT_VERSION)
      await refresh()
      navigate('/profile-setup', { replace: true })
    } catch (error) {
      console.error(error)
      setMessage(t('consent.saveFailed'))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('consent.title')} />
      <div className="consent-list">
        <label className="consent-item consent-item--all">
          <input type="checkbox" checked={allChecked} onChange={toggleAll} />
          <span>{t('consent.all')}</span>
        </label>
        {signupConsents.map((item) => (
          <div className="consent-item" key={item.type}>
            <label>
              <input type="checkbox" checked={checked.has(item.type)} onChange={() => toggle(item.type)} />
              <span>
                {t(`consent.items.${item.type}`)}{' '}
                <em>{item.required ? t('consent.required') : t('consent.optional')}</em>
              </span>
            </label>
            {item.policy && (
              <Link className="consent-view" to={`/policy/${item.policy}`}>{t('consent.view')}</Link>
            )}
          </div>
        ))}
      </div>
      <p className="form-hint">{t('consent.locationNote')}</p>
      <button className="button-primary" disabled={!requiredDone || busy} onClick={handleSubmit}>
        {t('consent.submit')}
      </button>
      {message && <p className="form-message">{message}</p>}
    </>
  )
}
