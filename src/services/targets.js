// 이 파일이 하는 일: 후기 대상(targets) 등록·읽기.
// 컬럼 이름은 supabase/migrations/0002_categories_and_targets.sql 과 같아야 한다.
import { supabase } from './supabase.js'

const columns = 'id, kind, category_id, name, address, road_address, phone, latitude, longitude, external_source, external_place_id, map_visible, below_standard, created_at'

export async function fetchTarget(id) {
  const { data, error } = await supabase.from('targets').select(columns).eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

async function findByExternalId(source, placeId) {
  const { data, error } = await supabase
    .from('targets')
    .select('id')
    .eq('external_source', source)
    .eq('external_place_id', placeId)
    .maybeSingle()
  if (error) throw error
  return data
}

// 이미 등록된 장소면 새로 만들지 않고 기존 대상 id를 돌려준다(전달서 6장: 같은 장소 중복 방지).
export async function registerPlace(place, categoryId) {
  const existing = await findByExternalId(place.externalSource, place.externalPlaceId)
  if (existing) return { id: existing.id, isNew: false }

  const { data, error } = await supabase
    .from('targets')
    .insert({
      kind: 'place',
      category_id: categoryId,
      name: place.name,
      address: place.address,
      road_address: place.roadAddress,
      phone: place.phone || null,
      latitude: place.latitude,
      longitude: place.longitude,
      external_source: place.externalSource,
      external_place_id: place.externalPlaceId,
    })
    .select('id')
    .single()
  if (error?.code === '23505') {
    const again = await findByExternalId(place.externalSource, place.externalPlaceId)
    return { id: again.id, isNew: false }
  }
  if (error) throw error
  return { id: data.id, isNew: true }
}
