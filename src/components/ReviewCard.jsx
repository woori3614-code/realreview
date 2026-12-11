// 이 파일이 하는 일: 대상 페이지의 후기 카드 한 개. 인증 배지, 현지인·여행 중, 방문 정보, 특징, 이어 붙인 후기.
// 내 후기면 고치기(10일·잠금 규칙 안내)·이어 붙이기·지우기 버튼을 보여준다.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import StarRating from './StarRating.jsx'
import { deleteReview } from '../services/reviews.js'
import { localized } from '../i18n/localized.js'
import { t } from '../i18n/index.js'

export default function ReviewCard({ review, features, isMine, onChanged }) {
  const [confirming, setConfirming] = useState(false)
  const [now] = useState(() => Date.now())
  const label = (key) => localized(features.find((f) => f.key === key)?.label) || key
  const info = review.visit_info ?? {}
  const canEdit = isMine && !review.locked_at && new Date(review.editable_until).getTime() > now

  async function handleDelete() {
    if (!confirming) return setConfirming(true)
    await deleteReview(review.id)
    onChanged?.()
  }

  return (
    <article className="card review-card">
      <div className="review-meta">
        <strong>{review.author?.nickname}</strong>
        <span className="badge">{info.verification_level === 'high' ? t('review.levelHigh') : t('review.levelLow')}</span>
        {review.is_local != null && <span className="badge badge--soft">{review.is_local ? t('review.local') : t('review.traveling')}</span>}
      </div>
      <StarRating value={review.rating} readOnly />
      <p className="review-headline">{review.headline}</p>
      <p className="card-line">
        {info.visited_at && `${t('review.visitedAt')} ${info.visited_at.slice(0, 16).replace('T', ' ')}`}
        {info.price_per_person && ` · ${t('review.pricePerPerson')} ${Number(info.price_per_person).toLocaleString('ko-KR')}원`}
        {info.waiting_minutes != null && ` · ${t('review.waiting')} ${info.waiting_minutes}${t('timer.minutes')}`}
      </p>
      {review.pros && <p><b>{t('review.pros')}</b> {review.pros}</p>}
      {review.cons && <p><b>{t('review.cons')}</b> {review.cons}</p>}
      {review.body && <p className="review-body">{review.body}</p>}
      <div className="chip-row">
        {review.features?.map((f) => (
          <span key={f.feature_key} className={`chip chip--${f.stance}`}>{label(f.feature_key)} · {t(`review.stance.${f.stance}`)}</span>
        ))}
      </div>
      {review.followups?.map((f) => (
        <p key={f.id} className="followup">+{f.days_since_first}{t('review.daysLater')}: {f.body}</p>
      ))}
      {isMine && (
        <div className="review-actions">
          {canEdit ? (
            <Link className="button-small" to={`/targets/${review.target_id}/review?edit=1`}>{t('review.edit')}</Link>
          ) : (
            <span className="form-hint">{review.locked_at ? t('review.locked') : ''}</span>
          )}
          <Link className="button-small" to={`/targets/${review.target_id}/review`}>{t('review.addFollowup')}</Link>
          <button className="button-text" onClick={handleDelete}>{confirming ? t('review.deleteConfirm') : t('review.delete')}</button>
        </div>
      )}
      {canEdit && <p className="form-hint">{new Date(review.editable_until).toLocaleDateString('ko-KR')}{t('review.editUntil')}</p>}
    </article>
  )
}
