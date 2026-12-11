# 이 파일이 하는 일: supabase/seed/categories.tsv 를 읽어 0003_seed_categories.sql 을 만든다.
# 실행: python3 scripts/generate_category_seed.py supabase/seed/categories.tsv > supabase/migrations/0003_seed_categories.sql
import csv, json, sys
rows = list(csv.reader(open(sys.argv[1], encoding='utf-8'), delimiter='\t'))[1:]
legal = {'필요': 'required', '확인 권장': 'recommended', '불필요': 'none'}
def ko(s): return {'ko': s.strip()}
def items(s): return [ko(x) for x in s.split(', ') if x.strip()]
def q(v):
    if v is None: return 'null'
    if isinstance(v, (dict, list)): v = json.dumps(v, ensure_ascii=False)
    return "'" + str(v).replace("'", "''") + "'"
def verifs(s):
    out = []
    if '위치' in s or '현장' in s: out.append('visit')
    if '영수증' in s or '명세서' in s: out.append('receipt')
    if '송장' in s or '배달앱 주문' in s: out.append('invoice')
    if '예약' in s or '예매' in s: out.append('reservation')
    if any(k in s for k in ['결제 내역', '계약서', '증권', '납입', '고지서', '주민등록', '입주 증빙', '위임']): out.append('transaction')
    return '{' + ','.join(out) + '}'
vals = []
for i, r in enumerate(rows, 1):
    parent, name, feats, auto, ver, chips, aggs, follow, store, lg, reason = r
    features = [{'key': f'f{j:02d}', 'label': ko(f)} for j, f in enumerate(feats.split(', '), 1)]
    lc = legal[lg]
    vals.append('(' + ', '.join([str(i), q(ko(parent)), q(ko(name)), q(features), q(ko(auto)), q(ko(ver)),
        q(verifs(ver)), q(items(chips)), q(items(aggs)), q(ko(follow)), q(ko(store)), q(lc),
        q(reason or None), 'true' if lc != 'required' else 'false', str(i)]) + ')')
print("""-- 이 파일이 하는 일: '카테고리별 등록 정보' 시트(분야별 정보, 67개)를 categories 테이블에 넣는다.
-- 0002_categories_and_targets.sql 을 먼저 실행한 뒤 Run 한다. 여러 번 실행해도 최신 값으로 덮어쓴다.
-- 이 파일은 supabase/seed/categories.tsv 에서 자동으로 만들었다. 시트가 바뀌면 TSV를 고치고 다시 만든다.
-- 법률 확인이 '필요'인 15개 분야는 is_open = false (전달서 9장: 상담 전까지 열지 않음).
-- allowed_verifications 는 '인증 방법' 문구에서 자동 추출: visit(위치)·receipt(영수증)·invoice(송장)·reservation(예약)·transaction(결제 내역·계약서).
insert into public.categories (id, parent_name, name, features, auto_collect, verification_guide,
  allowed_verifications, card_chips, page_aggregates, followup_timing, store_mode, legal_check,
  legal_reason, is_open, sort_order)
values
""" + ',\n'.join(vals) + """
on conflict (id) do update set
  parent_name = excluded.parent_name, name = excluded.name, features = excluded.features,
  auto_collect = excluded.auto_collect, verification_guide = excluded.verification_guide,
  allowed_verifications = excluded.allowed_verifications, card_chips = excluded.card_chips,
  page_aggregates = excluded.page_aggregates, followup_timing = excluded.followup_timing,
  store_mode = excluded.store_mode, legal_check = excluded.legal_check,
  legal_reason = excluded.legal_reason, is_open = excluded.is_open,
  sort_order = excluded.sort_order, updated_at = now();""")
