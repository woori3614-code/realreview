// 이 파일이 하는 일: 작성(+) 탭. 아직 후기를 쓰지 않은 내 통과 인증 목록을 보여주고 후기 쓰기로 보낸다.
// 후기는 인증이 있어야만 쓸 수 있다(전달서 3장: 구매를 인증한 후기만).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { fetchUsableVerifications } from '../services/reviews.js'
import { t } from '../i18n/index.js'

export default function ReviewWritePage() {
  const { user } = useAuth()
  const [items, setItems] = useState(null)

  useEffect(() => {
    if (user) fetchUsableVerifications(user.id).then(setItems).catch(() => setItems([]))
  }, [user])

  if (!user) {
    return (
      <>
        <PageHeader title={t('write.title')} />
        <EmptyState text={t('write.comingSoon')} />
        <Link className="button-primary" to="/login">{t('me.signIn')}</Link>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t('write.title')} />
      <h2 className="section-title">{t('write.usable')}</h2>
      {items?.length === 0 && <p className="form-hint">{t('write.noUsable')}</p>}
      <ul className="place-list">
        {items?.map((v) => (
          <li key={v.id} className="place-item">
            <div>
              <strong>{v.target?.name}</strong>
              <small>{v.level === 'high' ? t('review.levelHigh') : t('review.levelLow')} · {new Date(v.created_at).toLocaleDateString('ko-KR')}</small>
            </div>
            <Link className="button-small" to={`/targets/${v.target_id}/review`}>{t('write.writeFor')}</Link>
          </li>
        ))}
      </ul>
      <Link className="button-text" to="/capture">{t('write.tryCamera')}</Link>
    </>
  )
}
