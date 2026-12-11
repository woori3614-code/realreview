// 이 파일이 하는 일: 대상(가게) 페이지. 이름·분야·주소, 인증·후기 쓰기 버튼, 웨이팅 타이머,
// 후기에서 따질 항목, 인증 후기 목록. 별점·장단점 %·방문자 집계는 9단계(점수 계산) 뒤에 채운다.
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import WaitingTimer from '../components/WaitingTimer.jsx'
import ReviewCard from '../components/ReviewCard.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { fetchTarget } from '../services/targets.js'
import { fetchCategory } from '../services/categories.js'
import { fetchTargetReviews } from '../services/reviews.js'
import { localized } from '../i18n/localized.js'
import { t } from '../i18n/index.js'

export default function TargetPage() {
  const { targetId } = useParams()
  const { state } = useLocation()
  const { user } = useAuth()
  const [target, setTarget] = useState(undefined)
  const [category, setCategory] = useState(null)
  const [reviews, setReviews] = useState([])

  const loadReviews = useCallback(() => {
    fetchTargetReviews(targetId).then(setReviews).catch(console.error)
  }, [targetId])

  useEffect(() => {
    fetchTarget(targetId)
      .then(async (found) => {
        setTarget(found)
        if (found) setCategory(await fetchCategory(found.category_id))
      })
      .catch(() => setTarget(null))
    loadReviews()
  }, [targetId, loadReviews])

  if (target === undefined) return <EmptyState text={t('target.loading')} />
  if (target === null) return <EmptyState text={t('target.notFound')} />

  const features = category?.features ?? []
  // 분야 특징에 '웨이팅'이 있으면 타이머를 보여준다(데이터로 결정, 전달서 3장)
  const hasWaiting = features.some((f) => localized(f.label).includes('웨이팅'))
  const myReview = user && reviews.find((r) => r.author_id === user.id)

  return (
    <>
      {state?.justRegistered === 'new' && <p className="notice-inline">{t('target.registered')}</p>}
      {state?.justRegistered === 'existing' && <p className="notice-inline">{t('target.alreadyRegistered')}</p>}
      <PageHeader title={target.name} />
      <section className="card">
        <p className="card-line">{localized(category?.parent_name)} · {localized(category?.name)}</p>
        <p className="card-line">{target.road_address || target.address}</p>
        <p className="card-line">{t('target.rating')}: {t('target.noRating')}</p>
        <div className="button-row">
          <Link className="button-primary" to={`/targets/${target.id}/verify`}>{t('target.verify')}</Link>
          <Link className="button-small" to={`/targets/${target.id}/review`}>
            {myReview ? t('review.addFollowup') : t('target.writeReview')}
          </Link>
        </div>
      </section>

      {hasWaiting && <WaitingTimer targetId={target.id} />}

      <section className="card">
        <strong className="card-title">{t('target.features')}</strong>
        <div className="chip-row">
          {features.map((feature) => <span key={feature.key} className="chip">{localized(feature.label)}</span>)}
        </div>
      </section>

      <section className="card">
        <strong className="card-title">{t('target.aggregates')}</strong>
        <p className="card-line">{t('target.aggregatesEmpty')}</p>
      </section>

      <h2 className="section-title">{t('target.reviews')} {reviews.length}</h2>
      {reviews.length === 0 && <p className="form-hint">{t('target.reviewsEmpty')}</p>}
      {reviews.map((review) => (
        <ReviewCard key={review.id} review={review} features={features}
          isMine={user?.id === review.author_id} onChanged={loadReviews} />
      ))}
    </>
  )
}
