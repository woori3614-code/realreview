// 이 파일이 하는 일: 앱 카메라 화면 조각. 카메라 켜기 → 촬영 → 다시 찍기/저장.
// 촬영 버튼을 누르는 순간 위치와 폰 시각을 함께 잡는다(전달서 7장). 저장되면 onSaved(촬영 기록)를 부른다.
// 인증(5단계)·후기 사진(6단계)·댓글 근거(7단계)에서 다시 쓴다.
import { useState } from 'react'
import { useCamera } from '../features/capture/useCamera.js'
import { getCurrentPosition } from '../services/location.js'
import { saveCapture } from '../services/captures.js'
import { t } from '../i18n/index.js'

export default function CameraCapture({ userId, purpose, targetId, onSaved }) {
  const { videoRef, status, start, stop, takePhoto } = useCamera()
  const [shot, setShot] = useState(null) // { photo, previewUrl, position, deviceTime }
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function handleShutter() {
    const deviceTime = new Date()
    const [photo, position] = await Promise.all([takePhoto(), getCurrentPosition()])
    stop()
    setShot({ photo, previewUrl: URL.createObjectURL(photo.blob), position, deviceTime })
  }

  async function handleRetake() {
    URL.revokeObjectURL(shot.previewUrl)
    setShot(null)
    await start()
  }

  async function handleSave() {
    setBusy(true)
    setMessage(t('capture.saving'))
    try {
      const saved = await saveCapture({ userId, purpose, targetId, ...shot })
      setMessage('')
      onSaved?.(saved, shot.previewUrl)
    } catch (error) {
      console.error(error)
      setMessage(`${t('capture.saveFailed')} (${error.message})`)
    }
    setBusy(false)
  }

  return (
    <div className="camera">
      <div className="camera-frame">
        {shot ? (
          <img src={shot.previewUrl} alt="" />
        ) : (
          <video ref={videoRef} playsInline muted />
        )}
      </div>
      {status === 'denied' && <p className="form-message">{t('capture.cameraDenied')}</p>}
      {!shot && status !== 'live' && (
        <button className="button-primary" onClick={start} disabled={status === 'starting'}>
          {t('capture.start')}
        </button>
      )}
      {!shot && status === 'live' && (
        <button className="camera-shutter" onClick={handleShutter} aria-label={t('capture.shutter')} />
      )}
      {shot && (
        <div className="camera-actions">
          <button className="button-small" onClick={handleRetake} disabled={busy}>{t('capture.retake')}</button>
          <button className="button-primary" onClick={handleSave} disabled={busy}>{t('capture.use')}</button>
        </div>
      )}
      <p className="form-hint">{t('capture.noGallery')}</p>
      {message && <p className="form-message">{message}</p>}
    </div>
  )
}
