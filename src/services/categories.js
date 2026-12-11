// 이 파일이 하는 일: 분야(categories) 읽기. 열린 분야만 RLS로 보인다.
import { supabase } from './supabase.js'

const columns = 'id, parent_name, name, features, allowed_verifications, card_chips, page_aggregates, sort_order'

export async function fetchOpenCategories() {
  const { data, error } = await supabase.from('categories').select(columns).order('sort_order')
  if (error) throw error
  return data
}

export async function fetchCategory(id) {
  const { data, error } = await supabase.from('categories').select(columns).eq('id', id).maybeSingle()
  if (error) throw error
  return data
}
