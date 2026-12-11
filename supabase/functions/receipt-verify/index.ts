// 이 파일이 하는 일: 영수증 결제 인증(높음). 앱 카메라로 찍은 영수증을 AI(Claude)로 읽고,
// 전달서 7장 규칙으로 자동 판정해 verifications에 기록한다. 사람 검수 없음.
//  - 상호(또는 사업자번호·전화)가 대상과 맞는지
//  - 결제 시각과 촬영(서버) 시각 차이가 12시간(임시) 이내인지
//  - 촬영 위치가 대상 근처인지
//  - 영수증 고유키(사업자번호+승인번호+결제 일시+금액 해시)가 처음 쓰이는지
// 필요한 Secret: ANTHROPIC_API_KEY. (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY는 Supabase가 자동으로 넣는다)
// 배포: Supabase 대시보드 > Edge Functions > Deploy a new function > Via Editor, 이름 receipt-verify.
import { createClient } from 'npm:@supabase/supabase-js@2'
import Anthropic from 'npm:@anthropic-ai/sdk'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

// AI가 돌려줄 영수증 항목. 못 읽은 칸은 null.
const receiptSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['is_receipt', 'store_name', 'business_number', 'store_phone', 'store_address',
    'paid_at', 'total_amount', 'approval_number'],
  properties: {
    is_receipt: { type: 'boolean', description: '사진이 실제 결제 영수증(카드·현금 영수증)이면 true' },
    store_name: { type: ['string', 'null'], description: '가맹점 상호' },
    business_number: { type: ['string', 'null'], description: '사업자등록번호 숫자 10자리, 하이픈 없이' },
    store_phone: { type: ['string', 'null'], description: '가맹점 전화번호 숫자만' },
    store_address: { type: ['string', 'null'] },
    paid_at: { type: ['string', 'null'], description: '결제 일시, 한국 시간 YYYY-MM-DDTHH:MM:SS' },
    total_amount: { type: ['integer', 'null'], description: '결제 합계 금액(원)' },
    approval_number: { type: ['string', 'null'], description: '카드 승인번호. 현금이면 현금영수증 승인번호' },
  },
}

async function readReceipt(imageBase64: string) {
  const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') })
  const response = await anthropic.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default', // 안전 분류로 거절되면 다른 모델이 이어서 처리
    output_config: { effort: 'low', format: { type: 'json_schema', schema: receiptSchema } },
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
        { type: 'text', text: '이 사진은 한국 가게의 결제 영수증일 수 있습니다. 보이는 내용만 그대로 옮기고, 보이지 않거나 흐린 칸은 null로 두세요. 추측하지 마세요.' },
      ],
    }],
  })
  if (response.stop_reason === 'refusal') return null
  const text = response.content.find((b) => b.type === 'text')
  return text && text.type === 'text' ? JSON.parse(text.text) : null
}

const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '')
const normalizeName = (s: string | null | undefined) =>
  (s ?? '').replace(/\(.*?\)|주식회사|㈜|\s|점$/g, '').toLowerCase()

// 상호 비교: 한쪽 이름이 다른 쪽에 들어 있으면 같은 가게로 본다(예: '태진한우' vs '태진한우 서면점').
function storeMatches(ocr: any, target: any) {
  if (target.business_number && ocr.business_number) {
    return digits(target.business_number) === digits(ocr.business_number)
  }
  if (target.phone && ocr.store_phone && digits(target.phone) === digits(ocr.store_phone)) return true
  const a = normalizeName(ocr.store_name)
  const b = normalizeName(target.name)
  return a.length >= 2 && b.length >= 2 && (a.includes(b) || b.includes(a))
}

function distanceM(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (d: number) => (d * Math.PI) / 180
  const h = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

async function sha256(text: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  // 1) 누가 요청했는지 확인
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const { data: userData } = await admin.auth.getUser(token)
  const user = userData?.user
  if (!user) return json({ error: 'not signed in' }, 401)

  const { captureId, targetId, partySize } = await req.json().catch(() => ({}))
  const { data: capture } = await admin.from('captures').select('*')
    .eq('id', captureId).eq('captured_by', user.id).maybeSingle()
  if (!capture) return json({ error: 'capture not found' }, 404)
  const { data: used } = await admin.from('verifications').select('id').eq('capture_id', captureId).maybeSingle()
  if (used) return json({ error: 'capture already used' }, 409)
  const { data: target } = await admin.from('targets').select('*').eq('id', targetId).is('deleted_at', null).maybeSingle()
  if (!target) return json({ error: 'target not found' }, 404)

  const { data: settingsRows } = await admin.from('app_settings').select('key, value')
  const setting = (key: string) => Number(settingsRows?.find((s) => s.key === key)?.value)

  // 2) 영수증 읽기
  const { data: file, error: downloadError } = await admin.storage.from('captures').download(capture.storage_path)
  if (downloadError || !file) return json({ error: 'image download failed' }, 500)
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const ocr = await readReceipt(btoa(binary))

  // 3) 규칙 판정(전달서 7장)
  let reason: string | null = null
  let distance: number | null = null
  let receiptKey: string | null = null
  if (!ocr || !ocr.is_receipt) reason = 'not_a_receipt'
  else if (!ocr.paid_at || !ocr.total_amount || !ocr.approval_number) reason = 'receipt_unreadable'
  else if (!storeMatches(ocr, target)) reason = 'store_mismatch'
  else {
    const paidAt = new Date(`${ocr.paid_at}+09:00`) // 영수증 시각은 한국 시간
    const hours = Math.abs(new Date(capture.recorded_at).getTime() - paidAt.getTime()) / 3600000
    if (!Number.isFinite(hours) || hours > setting('payment_capture_max_hours')) reason = 'paid_too_long_ago'
    else if (capture.latitude == null || target.latitude == null) reason = 'no_location'
    else {
      distance = distanceM(capture.latitude, capture.longitude, target.latitude, target.longitude)
      if (distance > setting('visit_radius_m')) reason = 'too_far'
    }
    receiptKey = await sha256([digits(ocr.business_number), digits(ocr.approval_number), ocr.paid_at, ocr.total_amount].join('|'))
  }
  if (!reason && receiptKey) {
    const { data: dup } = await admin.from('verifications').select('id')
      .eq('receipt_key_hash', receiptKey).is('companion_of', null).eq('status', 'passed').maybeSingle()
    if (dup) reason = 'receipt_already_used'
  }

  const { data: flags } = await admin.rpc('capture_anomaly_flags_by_id', { p_capture_id: captureId })
  const { data: verification, error: insertError } = await admin.from('verifications').insert({
    user_id: user.id,
    target_id: targetId,
    type: 'receipt',
    level: 'high',
    capture_id: captureId,
    status: reason ? 'failed' : 'passed',
    fail_reason: reason,
    distance_m: distance,
    ocr_result: ocr,
    receipt_key_hash: reason ? null : receiptKey,
    party_size: Math.min(Math.max(Number(partySize) || 1, 1), 50),
    anomaly_flags: flags ?? [],
  }).select('id, status, fail_reason, distance_m, ocr_result, party_size').single()
  if (insertError) return json({ error: insertError.message }, 500)

  // 4) 첫 결제 인증으로 대상의 사업자번호를 배운다(다음부터는 번호로 정확히 비교)
  if (!reason && !target.business_number && digits(ocr.business_number).length === 10) {
    await admin.from('targets').update({ business_number: digits(ocr.business_number) }).eq('id', targetId)
  }
  return json({ verification })
})
