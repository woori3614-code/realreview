// 이 파일이 하는 일: 카카오 로컬 API로 장소(가게)를 검색해 앱에 돌려주는 Edge Function.
// 전달서 4장: 외부 서비스 키는 Edge Function에만 둔다. 카카오 키는 Supabase Secrets의 KAKAO_REST_API_KEY.
// 지도 서비스를 바꾸면(예: Google) 이 파일과 src/services/maps.js만 고친다.
// 배포: Supabase 대시보드 > Edge Functions > Deploy a new function > Via Editor, 이름 place-search.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const apiKey = Deno.env.get('KAKAO_REST_API_KEY')
  if (!apiKey) return json({ error: 'KAKAO_REST_API_KEY is not set' }, 500)

  const { query, latitude, longitude } = await req.json().catch(() => ({}))
  if (typeof query !== 'string' || query.trim().length < 1 || query.length > 100) {
    return json({ error: 'query is required' }, 400)
  }

  const params = new URLSearchParams({ query: query.trim(), size: '15' })
  // 내 위치가 있으면 가까운 순으로 정렬한다.
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    params.set('y', String(latitude))
    params.set('x', String(longitude))
    params.set('sort', 'distance')
  }

  const response = await fetch(`https://dapi.kakao.com/v2/local/search/keyword.json?${params}`, {
    headers: { Authorization: `KakaoAK ${apiKey}` },
  })
  if (!response.ok) return json({ error: 'kakao request failed', status: response.status }, 502)

  const data = await response.json()
  // 앱에 필요한 칸만 골라 같은 모양으로 돌려준다.
  const places = (data.documents ?? []).map((doc: Record<string, string>) => ({
    externalSource: 'kakao',
    externalPlaceId: doc.id,
    name: doc.place_name,
    categoryText: doc.category_name,
    categoryGroupCode: doc.category_group_code,
    address: doc.address_name,
    roadAddress: doc.road_address_name,
    phone: doc.phone,
    latitude: Number(doc.y),
    longitude: Number(doc.x),
    distanceMeters: doc.distance ? Number(doc.distance) : null,
  }))
  return json({ places })
})
