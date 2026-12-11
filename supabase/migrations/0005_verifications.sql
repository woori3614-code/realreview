-- 이 파일이 하는 일: 5단계(인증)에 필요한 설정값 테이블, verifications(인증) 테이블,
-- 방문 인증 함수 verify_visit, 동행자 태그 함수 tag_companions.
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 Run 한다. 여러 번 실행해도 된다.
-- 전달서 7장 인증 규칙. 사람 검수 없이 자동 판정하고, 이상 패턴은 표시만 한다.

-- 1) 서버가 쓰는 임시값(전달서 11장). 화면 쪽 값은 src/config/settings.js 에 같은 값이 있다.
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
drop policy if exists "app_settings_read" on public.app_settings;
create policy "app_settings_read" on public.app_settings for select to anon, authenticated using (true);
revoke insert, update, delete on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;

insert into public.app_settings (key, value, description) values
  ('visit_radius_m', '200', '방문 인증 반경(미터)'),
  ('payment_capture_max_hours', '12', '결제 시각과 촬영 시각 최대 차이(시간)'),
  ('capture_max_age_minutes', '30', '촬영 후 인증 신청까지 최대 시간(분)'),
  ('impossible_speed_kmh', '300', '이 속도보다 빠르게 이동한 인증은 이상 패턴으로 표시')
on conflict (key) do nothing;

create or replace function public.setting_number(p_key text)
returns double precision
language sql
stable
as $$ select (value #>> '{}')::double precision from public.app_settings where key = p_key $$;

-- 두 좌표 사이 거리(미터)
create or replace function public.distance_m(lat1 double precision, lon1 double precision,
  lat2 double precision, lon2 double precision)
returns double precision
language sql
immutable
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2)))
$$;

-- 2) 인증 ---------------------------------------------------------------------
create table if not exists public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  target_id uuid not null references public.targets (id),
  type text not null
    check (type in ('visit', 'receipt', 'invoice', 'reservation', 'transaction', 'sponsored_app')),
  level text not null check (level in ('low', 'high')),         -- 방문=낮음, 결제=높음
  capture_id uuid unique references public.captures (id),        -- 촬영본 하나는 인증 한 번에만
  status text not null check (status in ('passed', 'failed')),
  fail_reason text,
  distance_m real,                                               -- 촬영 위치와 대상 거리
  ocr_result jsonb,                                              -- 상호·사업자번호·결제 일시·금액·승인번호
  receipt_key_hash text,                                         -- 영수증 고유키 해시
  party_size smallint,                                           -- 인원
  companion_of uuid references public.verifications (id),        -- 동행자 인증이면 결제자 인증 id
  anomaly_flags text[] not null default '{}',                    -- 이상 패턴(신뢰 반영을 낮춤)
  created_at timestamptz not null default now()
);

-- 같은 영수증은 결제자 인증 한 번만(동행자 인증은 companion_of로 구분).
create unique index if not exists verifications_receipt_key_once
  on public.verifications (receipt_key_hash)
  where receipt_key_hash is not null and companion_of is null and status = 'passed';
create index if not exists verifications_user_target_idx on public.verifications (user_id, target_id);

alter table public.verifications enable row level security;

drop policy if exists "verifications_select_own" on public.verifications;
create policy "verifications_select_own" on public.verifications
  for select to authenticated
  using (user_id = auth.uid());

-- 사용자는 직접 넣거나 고칠 수 없다. 아래 함수와 Edge Function만 만든다.
revoke insert, update, delete on public.verifications from anon, authenticated;
grant select on public.verifications to authenticated;

-- 이상 패턴: 직전 촬영과 비교해 너무 빠르게 이동했는지
create or replace function public.capture_anomaly_flags(p_capture public.captures)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  prev public.captures;
  hours double precision;
  flags text[] := '{}';
begin
  select * into prev from public.captures
  where captured_by = p_capture.captured_by and id <> p_capture.id
    and latitude is not null and recorded_at < p_capture.recorded_at
  order by recorded_at desc limit 1;
  if found then
    hours := greatest(extract(epoch from p_capture.recorded_at - prev.recorded_at) / 3600, 1.0 / 60);
    if public.distance_m(prev.latitude, prev.longitude, p_capture.latitude, p_capture.longitude) / 1000 / hours
       > public.setting_number('impossible_speed_kmh') then
      flags := flags || 'impossible_travel';
    end if;
  end if;
  if abs(extract(epoch from p_capture.recorded_at - p_capture.device_time)) > 600 then
    flags := flags || 'device_time_mismatch'; -- 폰 시각이 서버와 10분 넘게 다름
  end if;
  return flags;
end;
$$;

-- 3) 방문 인증(낮음): 촬영 위치가 대상 반경 안이면 통과(전달서 7장)
create or replace function public.verify_visit(p_capture_id uuid, p_target_id uuid)
returns public.verifications
language plpgsql
security definer
set search_path = public
as $$
declare
  cap public.captures;
  tgt public.targets;
  dist double precision;
  reason text;
  result public.verifications;
begin
  select * into cap from public.captures where id = p_capture_id and captured_by = auth.uid();
  if not found then raise exception 'capture not found'; end if;
  select * into tgt from public.targets where id = p_target_id and deleted_at is null;
  if not found then raise exception 'target not found'; end if;
  if exists (select 1 from public.verifications where capture_id = p_capture_id) then
    raise exception 'capture already used';
  end if;

  if cap.latitude is null then
    reason := 'no_location';
  elsif tgt.latitude is null then
    reason := 'target_has_no_location';
  elsif cap.recorded_at < now() - make_interval(mins => public.setting_number('capture_max_age_minutes')::int) then
    reason := 'capture_too_old';
  else
    dist := public.distance_m(cap.latitude, cap.longitude, tgt.latitude, tgt.longitude);
    if dist > public.setting_number('visit_radius_m') then reason := 'too_far'; end if;
  end if;

  insert into public.verifications (user_id, target_id, type, level, capture_id, status, fail_reason,
    distance_m, anomaly_flags)
  values (auth.uid(), p_target_id, 'visit', 'low', p_capture_id,
    case when reason is null then 'passed' else 'failed' end, reason, dist,
    public.capture_anomaly_flags(cap))
  returning * into result;
  return result;
end;
$$;

revoke all on function public.verify_visit(uuid, uuid) from public, anon;
grant execute on function public.verify_visit(uuid, uuid) to authenticated;

-- 4) 동행자 태그: 결제 인증이 통과한 결제자가 닉네임으로 동행자를 태그하면
--    동행자도 같은 영수증으로 결제 인증을 받는다(전달서 7장). 인원 수 - 1 명까지.
create or replace function public.tag_companions(p_verification_id uuid, p_nicknames text[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  payer public.verifications;
  companion_id uuid;
  nick text;
  added integer := 0;
  max_companions integer;
begin
  select * into payer from public.verifications
  where id = p_verification_id and user_id = auth.uid() and status = 'passed'
    and level = 'high' and companion_of is null;
  if not found then raise exception 'payer verification not found'; end if;

  max_companions := greatest(coalesce(payer.party_size, 1) - 1, 0)
    - (select count(*) from public.verifications where companion_of = payer.id);

  foreach nick in array p_nicknames loop
    exit when added >= max_companions;
    select id into companion_id from public.profiles
    where nickname = trim(nick) and deleted_at is null and id <> auth.uid();
    continue when companion_id is null;
    continue when exists (select 1 from public.verifications
      where companion_of = payer.id and user_id = companion_id);
    insert into public.verifications (user_id, target_id, type, level, status, ocr_result,
      receipt_key_hash, party_size, companion_of)
    values (companion_id, payer.target_id, payer.type, 'high', 'passed', payer.ocr_result,
      payer.receipt_key_hash, payer.party_size, payer.id);
    added := added + 1;
  end loop;
  return added;
end;
$$;

revoke all on function public.tag_companions(uuid, text[]) from public, anon;
grant execute on function public.tag_companions(uuid, text[]) to authenticated;

-- 5) 결제 인증(영수증)용: 대상의 사업자번호(첫 결제 인증 때 자동으로 채움)와
--    Edge Function(receipt-verify)이 쓰는 이상 패턴 함수
alter table public.targets add column if not exists business_number text;

create or replace function public.capture_anomaly_flags_by_id(p_capture_id uuid)
returns text[]
language sql
stable
security definer
set search_path = public
as $$ select public.capture_anomaly_flags(c) from public.captures c where c.id = p_capture_id $$;

revoke all on function public.capture_anomaly_flags_by_id(uuid) from public, anon, authenticated;
