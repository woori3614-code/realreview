// 이 파일이 하는 일: AI 특징 힌트. 후기 글을 읽고 분야 템플릿의 특징 중 '이미 다룬 항목'의 키만 돌려준다.
// 전달서 7장: 힌트는 특징 이름만 보여주고 좋다/나쁘다는 말을 붙이지 않는다. 쓴 항목은 체크 표시.
// 그래서 AI는 '다뤘는지'만 판단하고 평가(장점/단점)는 하지 않는다. 장단점은 작성자가 직접 고른다.
// 필요한 Secret: ANTHROPIC_API_KEY. 배포 이름: feature-hints.
import { createClient } from 'npm:@supabase/supabase-js@2'
import Anthropic from 'npm:@anthropic-ai/sdk'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const { data: userData } = await admin.auth.getUser(token)
  if (!userData?.user) return json({ error: 'not signed in' }, 401)

  const { categoryId, text } = await req.json().catch(() => ({}))
  if (typeof text !== 'string' || text.trim().length < 10 || text.length > 8000) return json({ mentioned: [] })
  const { data: category } = await admin.from('categories').select('features').eq('id', categoryId).maybeSingle()
  if (!category) return json({ error: 'category not found' }, 404)

  const features = (category.features as { key: string; label: { ko: string } }[])
  const keys = features.map((f) => f.key)
  const list = features.map((f) => `${f.key}: ${f.label.ko}`).join('\n')

  const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') })
  const response = await anthropic.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 1000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {
      effort: 'low',
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['mentioned'],
          properties: { mentioned: { type: 'array', items: { type: 'string', enum: keys } } },
        },
      },
    },
    system: '후기 글이 아래 특징 항목 중 무엇을 다뤘는지만 표시합니다. 좋고 나쁨은 판단하지 않습니다. 글에 실제로 언급된 항목의 key만 고르세요.',
    messages: [{ role: 'user', content: `특징 항목:\n${list}\n\n후기 글:\n${text}` }],
  })
  if (response.stop_reason === 'refusal') return json({ mentioned: [] })
  const block = response.content.find((b) => b.type === 'text')
  const parsed = block && block.type === 'text' ? JSON.parse(block.text) : { mentioned: [] }
  return json({ mentioned: (parsed.mentioned as string[]).filter((k) => keys.includes(k)) })
})
