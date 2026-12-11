// 이 파일이 하는 일: 후기 입력 양식(별점, 한 줄 평, 장점·단점, 본문, 특징 힌트, 사진, 웨이팅).
// 새 후기와 고치기에 같이 쓴다. 저장은 부모가 onSubmit으로 한다.
// 전달서 7장: 단점은 필수가 아님, AI 힌트는 특징 이름만, 쓴 항목은 체크, '10일 수정·평가 시 잠김' 안내.
import { useEffect, useMemo, useState } from 'react'
import StarRating from './StarRating.jsx'
import FeatureChips from './FeatureChips.jsx'
import CameraCapture from './CameraCapture.jsx'
import { locallyMentioned } from '../features/review/featureMatch.js'
import { fetchFeatureHints } from '../services/reviews.js'
import { t } from '../i18n/index.js'

export default function ReviewForm({ userId, category, targetId, initial, waitingMinutes, allowPhotos, submitLabel, onSubmit }) {
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [headline, setHeadline] = useState(initial?.headline ?? '')
  const [pros, setPros] = useState(initial?.pros ?? '')
  const [cons, setCons] = useState(initial?.cons ?? '')
  const [body, setBody] = useState(initial?.body ?? '')
  const [stances, setStances] = useState(() =>
    Object.fromEntries((initial?.features ?? []).map((f) => [f.feature_key, f.stance])))
  const [aiMentioned, setAiMentioned] = useState(new Set())
  const [photos, setPhotos] = useState([]) // [{ id, previewUrl }]
  const [cameraOpen, setCameraOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const features = useMemo(() => category?.features ?? [], [category])
  const allText = [headline, pros, cons, body].join('\n')
  const mentioned = new Set([...locallyMentioned(features, allText), ...aiMentioned])

  // 글을 쓰다 2초 멈추면 AI에게 다룬 항목을 묻는다(전달서 7장 AI 특징 힌트).
  useEffect(() => {
    if (!category || allText.trim().length < 20) return undefined
    const id = setTimeout(() => {
      fetchFeatureHints(category.id, allText).then((keys) => setAiMentioned(new Set(keys)))
    }, 2000)
    return () => clearTimeout(id)
  }, [allText, category])

  const valid = rating >= 1 && headline.trim().length >= 2

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    // 체크만 되고 장단점을 고르지 않은 항목은 '언급만'으로 저장한다.
    const all = { ...Object.fromEntries([...mentioned].map((k) => [k, 'mention'])), ...stances }
    try {
      await onSubmit({
        rating, headline, pros, cons, body, waitingMinutes,
        features: Object.entries(all).map(([key, stance]) => ({ key, stance })),
        photoCaptureIds: photos.map((p) => p.id),
      })
    } catch (error) {
      console.error(error)
      setMessage(`${t('review.saveFailed')} (${error.message})`)
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field"><span>{t('review.rating')}</span><StarRating value={rating} onChange={setRating} /></div>
      <label className="field"><span>{t('review.headline')}</span>
        <input maxLength={60} placeholder={t('review.headlinePlaceholder')} value={headline} onChange={(e) => setHeadline(e.target.value)} /></label>
      <label className="field"><span>{t('review.pros')}</span>
        <textarea rows={2} value={pros} onChange={(e) => setPros(e.target.value)} /></label>
      <label className="field"><span>{t('review.cons')}</span>
        <textarea rows={2} value={cons} onChange={(e) => setCons(e.target.value)} /></label>
      <label className="field"><span>{t('review.body')}</span>
        <textarea rows={5} placeholder={t('review.bodyPlaceholder')} value={body} onChange={(e) => setBody(e.target.value)} /></label>

      <div className="field">
        <span>{t('review.features')}</span>
        <small>{t('review.featuresHint')}</small>
        <FeatureChips features={features} mentioned={mentioned} stances={stances} onChange={setStances} />
      </div>

      {waitingMinutes != null && <p className="form-hint">{t('review.waiting')}: {waitingMinutes}{t('timer.minutes')}</p>}

      {allowPhotos && (
        <div className="field">
          <span>{t('review.photos')}</span>
          <div className="photo-row">{photos.map((p) => <img key={p.id} src={p.previewUrl} alt="" />)}</div>
          {cameraOpen ? (
            <CameraCapture userId={userId} purpose="review_photo" targetId={targetId}
              onSaved={(capture, previewUrl) => { setPhotos([...photos, { id: capture.id, previewUrl }]); setCameraOpen(false) }} />
          ) : (
            <button type="button" className="button-small" onClick={() => setCameraOpen(true)}>{t('review.addPhoto')}</button>
          )}
        </div>
      )}

      <p className="form-hint">{t('review.rules')}</p>
      <button className="button-primary" disabled={!valid || busy}>{submitLabel}</button>
      {message && <p className="form-message">{message}</p>}
    </form>
  )
}
