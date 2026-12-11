// 이 파일이 하는 일: 앱 카메라 촬영본을 Storage(captures 버킷)에 올리고 captures 기록을 만든다.
// 촬영 시각은 DB가 서버 시각으로 넣는다(전달서 7장). 컬럼은 0004_captures.sql 과 같아야 한다.
import { supabase } from './supabase.js'

const BUCKET = 'captures'

export async function saveCapture({ userId, photo, position, deviceTime, purpose = 'verification', targetId = null }) {
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, photo.blob, { contentType: 'image/jpeg', upsert: false })
  if (uploadError) throw uploadError

  const { data, error } = await supabase
    .from('captures')
    .insert({
      storage_path: path,
      device_time: deviceTime.toISOString(),
      latitude: position?.latitude ?? null,
      longitude: position?.longitude ?? null,
      location_accuracy_m: position?.accuracy ?? null,
      location_status: position ? 'ok' : 'unavailable',
      purpose,
      target_id: targetId,
      width: photo.width,
      height: photo.height,
    })
    .select('id, storage_path, recorded_at, latitude, longitude, location_accuracy_m')
    .single()
  if (error) throw error
  return data
}

// 비공개 사진을 잠깐(10분) 볼 수 있는 주소
export async function getCaptureUrl(path) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 600)
  if (error) throw error
  return data.signedUrl
}
