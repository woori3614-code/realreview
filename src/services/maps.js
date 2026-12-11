// 이 파일이 하는 일: 장소 검색. 실제 검색은 Edge Function(place-search)이 카카오 API로 한다.
// 전달서 4장: 지도 모듈은 교체 가능하게 이 파일 하나로만 부른다.
import { supabase } from './supabase.js'

// query: 검색어, position: { latitude, longitude } 또는 null
export async function searchPlaces(query, position) {
  const { data, error } = await supabase.functions.invoke('place-search', {
    body: { query, latitude: position?.latitude, longitude: position?.longitude },
  })
  if (error) {
    // Edge Function이 돌려준 오류 내용을 꺼내 원인을 알 수 있게 한다(예: 키 없음, 카카오 거절).
    let detail = error.message
    try {
      const body = await error.context.json()
      detail = [body.error, body.status, body.code, body.message].filter(Boolean).join(' ')
    } catch {
      // 본문이 JSON이 아니면 기본 메시지를 쓴다.
    }
    throw new Error(detail)
  }
  return data.places
}

// 카카오 분류 코드 → 우리 분야 id(시트 순서). 사용자가 바꿀 수 있는 '추천값'일 뿐이다.
const kakaoGroupToCategory = { FD6: 1, CE7: 2, AD5: 5 }

export function suggestCategoryId(place) {
  return kakaoGroupToCategory[place.categoryGroupCode] ?? null
}
