// 이 파일이 하는 일: 후기 쓰기·고치기·이어 붙이기 화면. 주소: /targets/:targetId/review
//  - 내 후기가 없으면: 통과한 인증으로 새 후기(대상당 1개, 전달서 7장)
//  - 내 후기가 있고 ?edit=1 이면: 고치기(10일 이내·잠기지 않았을 때)
//  - 내 후기가 있으면: 이어 붙인 후기(점수 미반영)
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import ReviewForm from '../components/ReviewForm.jsx'
import { useAuth } from '../features/auth/authContext.js'
import { useWaitingTimer } from '../features/review/useWaitingTimer.js'
import { fetchTarget } from '../services/targets.js'
import { fetchCategory } from '../services/categories.js'
import { addFollowup, createReview, fetchMyReview, fetchUsableVerifications, updateReview } from '../services/reviews.js'
import { t } from '../i18n/index.js'

export default function ReviewEditorPage() {
  const { targetId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const timer = useWaitingTimer(targetId)
  const [state, setState] = useState(null) // { target, category, myReview, verification }
  const [followup, setFollowup] = useState('')

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const target = await fetchTarget(targetId)
      const [category, myReview, usable] = await Promise.all([
        fetchCategory(target.category_id), fetchMyReview(user.id, targetId), fetchUsableVerifications(user.id),
      ])
      setState({ target, category, myReview, verification: usable.find((v) => v.target_id === targetId) })
    })().catch(console.error)
  }, [user, targetId])

  if (!user) return <Link className="button-primary" to="/login">{t('me.signIn')}</Link>
  if (!state) return null
  const { target, category, myReview, verification } = state
  const back = () => navigate(`/targets/${targetId}`)

  if (myReview && params.get('edit')) {
    return (
      <>
        <PageHeader title={`${target.name} ${t('review.editTitle')}`} />
        <ReviewForm userId={user.id} category={category} targetId={targetId} initial={myReview}
          submitLabel={t('review.save')}
          onSubmit={async (input) => { await updateReview(myReview.id, input); back() }} />
      </>
    )
  }

  if (myReview) {
    async function submitFollowup(event) {
      event.preventDefault()
      await addFollowup(myReview.id, followup, verification?.id ?? null)
      back()
    }
    return (
      <>
        <PageHeader title={`${target.name} ${t('review.followupTitle')}`} />
        <form className="form" onSubmit={submitFollowup}>
          <label className="field"><span>{t('review.followupBody')}</span>
            <textarea rows={5} value={followup} onChange={(e) => setFollowup(e.target.value)} />
            <small>{t('review.followupHint')}</small></label>
          <button className="button-primary" disabled={followup.trim().length < 2}>{t('review.followupSubmit')}</button>
        </form>
      </>
    )
  }

  if (!verification) {
    return (
      <>
        <PageHeader title={t('review.createTitle')} />
        <p className="form-hint">{t('review.needVerification')}</p>
        <Link className="button-primary" to={`/targets/${targetId}/verify`}>{t('target.verify')}</Link>
      </>
    )
  }

  return (
    <>
      <PageHeader title={`${target.name} ${t('review.createTitle')}`} />
      <ReviewForm userId={user.id} category={category} targetId={targetId} allowPhotos
        waitingMinutes={timer.minutes} submitLabel={t('review.submit')}
        onSubmit={async (input) => {
          await createReview({ ...input, verificationId: verification.id })
          timer.reset()
          back()
        }} />
    </>
  )
}
