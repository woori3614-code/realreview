// 이 파일이 하는 일: 웨이팅 타이머 화면 조각. 가게 페이지에서 줄 설 때 켠다.
import { useWaitingTimer } from '../features/review/useWaitingTimer.js'
import { t } from '../i18n/index.js'

export default function WaitingTimer({ targetId }) {
  const { running, elapsedSeconds, minutes, start, stop, reset } = useWaitingTimer(targetId)
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')
  const ss = String(elapsedSeconds % 60).padStart(2, '0')
  return (
    <section className="card">
      <strong className="card-title">{t('timer.title')}</strong>
      {minutes != null ? (
        <p className="card-line">{t('timer.result')} {minutes}{t('timer.minutes')}{' '}
          <button className="button-text" onClick={reset}>{t('timer.reset')}</button></p>
      ) : running ? (
        <div className="timer-row">
          <span className="timer-clock">{mm}:{ss}</span>
          <button className="button-small" onClick={stop}>{t('timer.stop')}</button>
        </div>
      ) : (
        <>
          <p className="card-line">{t('timer.hint')}</p>
          <button className="button-small" onClick={start}>{t('timer.start')}</button>
        </>
      )}
    </section>
  )
}
