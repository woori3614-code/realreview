// 이 파일이 하는 일: 휴대폰 번호로 인증번호를 받아 로그인(처음이면 가입)하는 화면.
// 전달서 10장 2단계: 개발 중에는 Supabase 테스트 번호로 문자 없이 인증한다.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { sendPhoneCode, verifyPhoneCode } from '../services/auth.js'
import { toInternationalPhone } from '../features/auth/phone.js'
import { t } from '../i18n/index.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const [phoneInput, setPhoneInput] = useState('')
  const [phone, setPhone] = useState(null) // 인증번호를 보낸 번호(국제 형식)
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSend(event) {
    event.preventDefault()
    const international = toInternationalPhone(phoneInput)
    if (!international) return setMessage(t('login.invalidPhone'))
    setBusy(true)
    try {
      await sendPhoneCode(international)
      setPhone(international)
      setMessage(t('login.codeSent'))
    } catch (error) {
      console.error(error)
      setMessage(t('login.sendFailed'))
    }
    setBusy(false)
  }

  async function handleVerify(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await verifyPhoneCode(phone, code.trim())
      navigate('/me', { replace: true })
    } catch (error) {
      console.error(error)
      setMessage(t('login.verifyFailed'))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('login.title')} />
      {!phone ? (
        <form className="form" onSubmit={handleSend}>
          <label className="field">
            <span>{t('login.phoneLabel')}</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={t('login.phonePlaceholder')}
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
          </label>
          <button className="button-primary" disabled={busy}>{t('login.sendCode')}</button>
        </form>
      ) : (
        <form className="form" onSubmit={handleVerify}>
          <label className="field">
            <span>{t('login.codeLabel')}</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button className="button-primary" disabled={busy || code.trim().length < 6}>
            {t('login.verify')}
          </button>
          <button type="button" className="button-text" onClick={() => setPhone(null)}>
            {t('login.resend')}
          </button>
        </form>
      )}
      {message && <p className="form-message">{message}</p>}
    </>
  )
}
