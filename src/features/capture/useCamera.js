// 이 파일이 하는 일: 브라우저 카메라(getUserMedia)를 켜고, 지금 화면을 JPEG 사진으로 찍는다.
// 전달서 4장: 앱 안에서만 촬영. 갤러리 업로드는 없다(파일 선택 입력을 만들지 않는다).
// 네이티브 앱 전환 때 Capacitor 카메라로 이 파일만 바꾼다.
import { useCallback, useEffect, useRef, useState } from 'react'

const MAX_WIDTH = 1600 // 저장 용량을 줄이려고 긴 변을 1600px로 맞춘다
const JPEG_QUALITY = 0.85

export function useCamera() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | starting | live | denied

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  const start = useCallback(async () => {
    setStatus('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
        audio: false,
      })
      streamRef.current = stream
      // '다시 찍기' 직후에는 video 요소가 아직 화면에 없을 수 있어 몇 프레임 기다린다.
      for (let i = 0; i < 10 && !videoRef.current; i += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setStatus('live')
    } catch (error) {
      console.error(error)
      setStatus('denied')
    }
  }, [])

  // 지금 화면을 사진으로 만든다. 사진(blob)과 크기를 돌려준다.
  const takePhoto = useCallback(async () => {
    const video = videoRef.current
    const scale = Math.min(1, MAX_WIDTH / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
    return { blob, width: canvas.width, height: canvas.height }
  }, [])

  useEffect(() => stop, [stop]) // 화면을 떠나면 카메라를 끈다

  return { videoRef, status, start, stop, takePhoto }
}
