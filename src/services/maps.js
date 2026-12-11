// 이 파일이 하는 일: 장소 검색. 실제 검색은 Edge Function(place-search)이 카카오 API로 한다.
// 전달서 4장: 지도 모듈은 교체 가능하게 이 파일 하나로만 부른다.
import { supabase } from './supabase.js'

// query: 검색어, position: { latitude, longitude } 또는 null
export async function searchPlaces(query, position) {
  const { data, error } = await supabase.functions.invoke('place-search', {
    body: { query, latitude: position?.latitude, longitude: position?.longitude },
  })
  if (error) throw error
  return data.places
}

// 카카오 분류 코드 → 우리 분야 id(시트 순서). 사용자가 바꿀 수 있는 '추천값'일 뿐이다.
const kakaoGroupToCategory = { FD6: 1, CE7: 2, AD5: 5 }

export function suggestCategoryId(place) {
  return kakaoGroupToCategory[place.categoryGroupCode] ?? null
}
