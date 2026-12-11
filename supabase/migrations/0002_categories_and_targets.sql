-- 이 파일이 하는 일: 3단계(분야와 대상)에 필요한 categories, targets 테이블과 RLS 정책.
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 Run 한다. 여러 번 실행해도 된다.
-- 분야 데이터 67개는 0003_seed_categories.sql 로 따로 넣는다.
-- 전달서 3장: 분야별 템플릿을 데이터로 관리해 코드 수정 없이 분야를 늘린다.

-- 1) 분야 ---------------------------------------------------------------------
-- 이름·항목은 다국어를 위해 {"ko": "..."} 형태(jsonb)로 저장한다. 나중에 "en" 등을 추가.
create table if not exists public.categories (
  id smallint primary key,                         -- '카테고리별 등록 정보' 시트의 순서(1~67)
  parent_name jsonb not null,                      -- 대분류 (예: {"ko": "음식·카페"})
  name jsonb not null,                             -- 세부 분야 (예: {"ko": "음식점"})
  features jsonb not null default '[]',            -- 특징 항목 [{ "key": "f01", "label": {"ko": "맛"} }]
  auto_collect jsonb,                              -- 자동 수집(방문 정보) 설명
  verification_guide jsonb,                        -- 인증 방법 설명
  allowed_verifications text[] not null default '{}', -- 허용 인증 유형: visit/receipt/invoice/reservation/transaction
  card_chips jsonb not null default '[]',          -- 검색 카드 칩 후보
  page_aggregates jsonb not null default '[]',     -- 대상 페이지 집계 항목
  followup_timing jsonb,                           -- 이어 붙인 후기 시점
  store_mode jsonb,                                -- 스토어 방식(문의만, 앱 내 결제 등)
  legal_check text not null default 'none'
    check (legal_check in ('required', 'recommended', 'none')), -- 법률 확인: 필요/확인 권장/불필요
  legal_reason text,                               -- 확인 이유
  is_open boolean not null default false,          -- 열림 여부. '필요' 분야는 법률 상담 전까지 false(전달서 9장)
  sort_order smallint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

-- 누구나(로그인 전 포함) 열린 분야를 볼 수 있다. 수정은 SQL Editor(관리자)에서만.
drop policy if exists "categories_select_open" on public.categories;
create policy "categories_select_open" on public.categories
  for select to anon, authenticated
  using (is_open);

revoke insert, update, delete on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;

-- 2) 후기 대상(가게·제품·서비스·전문가) -------------------------------------
create table if not exists public.targets (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'place'
    check (kind in ('place', 'product', 'service', 'expert')),
  category_id smallint not null references public.categories (id),
  name text not null check (char_length(name) between 1 and 100),
  brand text,                                      -- 제품용
  model text,                                      -- 제품용
  country text not null default 'KR',
  currency text not null default 'KRW',
  time_zone text not null default 'Asia/Seoul',
  address text,
  road_address text,
  phone text,                                      -- 가게 대표 전화(지도 API 공개 정보)
  latitude double precision,
  longitude double precision,
  external_source text,                            -- 장소 정보 출처 (예: kakao)
  external_place_id text,                          -- 출처의 장소 ID
  map_visible boolean not null default false,      -- 지도 노출 여부(전달서 7장 기준, 서버가 계산)
  below_standard boolean not null default false,   -- 기준 미달 표시(서버가 계산)
  owner_profile_id uuid references public.profiles (id), -- 연결된 가게 계정(나중에)
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (external_source, external_place_id)      -- 같은 장소를 두 번 등록하지 않는다
);

create index if not exists targets_category_idx on public.targets (category_id);
create index if not exists targets_location_idx on public.targets (latitude, longitude);

drop trigger if exists targets_touch_updated_at on public.targets;
create trigger targets_touch_updated_at
  before update on public.targets
  for each row execute function public.touch_updated_at();

alter table public.targets enable row level security;

-- 누구나 지워지지 않은 대상을 볼 수 있다(검색·대상 페이지).
drop policy if exists "targets_select_active" on public.targets;
create policy "targets_select_active" on public.targets
  for select to anon, authenticated
  using (deleted_at is null);

-- 로그인한 사람은 대상을 등록할 수 있다(첫 발견자). 등록자는 본인으로 기록된다.
-- 가게·브랜드 계정은 대상 등록도 막는다(전달서 3장 평가 사슬). account_type은 security definer 함수로 확인(42P17 회피).
create or replace function public.my_account_type()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select account_type from public.profiles where id = auth.uid()
$$;

drop policy if exists "targets_insert_general" on public.targets;
create policy "targets_insert_general" on public.targets
  for insert to authenticated
  with check (created_by = auth.uid() and public.my_account_type() = 'general');

-- 수정·삭제는 사용자에게 열지 않는다. 지도 노출·기준 미달은 서버만 바꾼다.
revoke insert, update, delete on public.targets from anon, authenticated;
grant select on public.targets to anon, authenticated;
grant insert (kind, category_id, name, brand, model, country, currency, time_zone, address,
  road_address, phone, latitude, longitude, external_source, external_place_id)
  on public.targets to authenticated;
