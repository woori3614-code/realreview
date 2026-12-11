// 이 파일이 하는 일: 가입 마지막 단계. 닉네임과 거주 지역(나라·시도·시군구)을 받는다.
// 거주 지역은 후기마다 '현지인·여행 중' 표시에 쓴다(전달서 7장). 지금은 한국만(전달서 3장).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { updateMyProfile } from '../services/profiles.js'
import { t, tList } from '../i18n/index.js'

export default function ProfileSetupPage() {
  const navigate = useNavigate()
  const { user, profile, refresh } = useAuth()
  const [nickname, setNickname] = useState(profile?.nickname ?? '')
  const [sido, setSido] = useState(profile?.region_sido ?? '부산광역시')
  const [sigungu, setSigungu] = useState(profile?.region_sigungu ?? '')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const valid = nickname.trim().length >= 2 && nickname.trim().length <= 20 && sigungu.trim()

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await updateMyProfile(user.id, {
        nickname: nickname.trim(),
        country: 'KR',
        region_sido: sido,
        region_sigungu: sigungu.trim(),
        language: 'ko',
      })
      await refresh()
      navigate('/', { replace: true })
    } catch (error) {
      console.error(error)
      // 23505 = unique 위반(닉네임 중복)
      setMessage(error.code === '23505' ? t('profileSetup.nicknameTaken') : t('profileSetup.saveFailed'))
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('profileSetup.title')} />
      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span>{t('profileSetup.nickname')}</span>
          <input value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} />
          <small>{t('profileSetup.nicknameHint')}</small>
        </label>
        <label className="field">
          <span>{t('profileSetup.sido')}</span>
          <select value={sido} onChange={(e) => setSido(e.target.value)}>
            {tList('regions').map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('profileSetup.sigungu')}</span>
          <input
            placeholder={t('profileSetup.sigunguPlaceholder')}
            value={sigungu}
            onChange={(e) => setSigungu(e.target.value)}
          />
          <small>{t('profileSetup.regionHint')}</small>
        </label>
        <button className="button-primary" disabled={!valid || busy}>{t('profileSetup.submit')}</button>
      </form>
      {message && <p className="form-message">{message}</p>}
    </>
  )
}
