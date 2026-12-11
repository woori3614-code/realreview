// 이 파일이 하는 일: 후기 쓰기·고치기·지우기·이어 붙이기와 후기 읽기.
// 쓰기는 모두 DB 함수(0006_reviews.sql)로만 한다. 규칙(대상당 1개, 10일 수정, 잠금)은 서버가 지킨다.
import { supabase } from './supabase.js'

const reviewColumns = 'id, author_id, target_id, rating, headline, body, pros, cons, visit_info, is_sponsored, is_local, editable_until, locked_at, created_at, author:profiles!reviews_author_id_fkey(nickname, trust_score), features:review_features(feature_key, stance), followups:review_followups(id, body, days_since_first, created_at), photos:review_photos(sort_order, capture:captures(storage_path))'

export async function createReview(input) {
  const { data, error } = await supabase.rpc('create_review', {
    p_verification_id: input.verificationId,
    p_rating: input.rating,
    p_headline: input.headline,
    p_body: input.body,
    p_pros: input.pros,
    p_cons: input.cons,
    p_waiting_minutes: input.waitingMinutes ?? null,
    p_features: input.features,
    p_photo_capture_ids: input.photoCaptureIds ?? [],
  })
  if (error) throw error
  return data
}

export async function updateReview(reviewId, input) {
  const { error } = await supabase.rpc('update_review', {
    p_review_id: reviewId,
    p_rating: input.rating,
    p_headline: input.headline,
    p_body: input.body,
    p_pros: input.pros,
    p_cons: input.cons,
    p_features: input.features,
  })
  if (error) throw error
}

export async function deleteReview(reviewId) {
  const { error } = await supabase.rpc('delete_review', { p_review_id: reviewId })
  if (error) throw error
}

export async function addFollowup(reviewId, body, verificationId = null) {
  const { error } = await supabase.rpc('add_review_followup', {
    p_review_id: reviewId, p_body: body, p_verification_id: verificationId,
  })
  if (error) throw error
}

export async function fetchTargetReviews(targetId) {
  const { data, error } = await supabase.from('reviews').select(reviewColumns)
    .eq('target_id', targetId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchMyReview(userId, targetId) {
  const { data, error } = await supabase.from('reviews').select(reviewColumns)
    .eq('author_id', userId).eq('target_id', targetId).maybeSingle()
  if (error) throw error
  return data
}

// 아직 후기에 쓰지 않은 내 통과 인증(작성 탭 목록용)
export async function fetchUsableVerifications(userId) {
  const { data, error } = await supabase.from('verifications')
    .select('id, target_id, type, level, created_at, target:targets(name), review:reviews(id)')
    .eq('user_id', userId).eq('status', 'passed').order('created_at', { ascending: false }).limit(30)
  if (error) throw error
  return data.filter((v) => !v.review || v.review.length === 0)
}

// AI 특징 힌트(Edge Function). 실패해도 화면은 동작해야 하므로 빈 목록을 돌려준다.
export async function fetchFeatureHints(categoryId, text) {
  const { data, error } = await supabase.functions.invoke('feature-hints', { body: { categoryId, text } })
  if (error) return []
  return data.mentioned ?? []
}
