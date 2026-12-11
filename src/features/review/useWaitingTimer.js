// 이 파일이 하는 일: 맛집 웨이팅 타이머. 줄 서기 시작할 때 켜고, 입장할 때 멈춘다.
// 전달서 7장: 웨이팅은 앱 타이머로 채운다. 앱을 닫아도 이어지도록 폰에 시작 시각을 저장한다.
import { useCallback, useEffect, useState } from 'react'

const keyFor = (targetId) => `waiting-timer:${targetId}`

function read(targetId) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(targetId))) ?? {}
  } catch {
    return {}
  }
}

export function useWaitingTimer(targetId) {
  const [state, setState] = useState(() => read(targetId)) // { startedAt, minutes }
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!state.startedAt || state.minutes != null) return undefined
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [state])

  const save = useCallback((next) => {
    localStorage.setItem(keyFor(targetId), JSON.stringify(next))
    setState(next)
  }, [targetId])

  const start = () => save({ startedAt: Date.now() })
  const stop = () => save({ ...state, minutes: Math.round((Date.now() - state.startedAt) / 60000) })
  const reset = () => save({})

  const running = Boolean(state.startedAt) && state.minutes == null
  const elapsedSeconds = running ? Math.floor((now - state.startedAt) / 1000) : 0
  return { running, elapsedSeconds, minutes: state.minutes ?? null, start, stop, reset }
}
