-- 이 파일이 하는 일: 2단계(가입과 동의)에 필요한 profiles, consents 테이블과 RLS 정책.
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 Run 한다. 여러 번 실행해도 되도록 만들었다.
-- 전달서 6장 profiles, 9장 위치정보 동의 시각 저장.

-- 1) 사용자 프로필 ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text unique check (char_length(nickname) between 2 and 20),
  phone_verified_at timestamptz,
  -- 계정 종류: 일반 / 가게 / 브랜드 / 전문가 (전달서 6장)
  account_type text not null default 'general'
    check (account_type in ('general', 'store', 'brand', 'expert')),
  country text not null default 'KR',
  region_sido text,            -- 거주 시·도 (예: 부산광역시)
  region_sigungu text,         -- 거주 시·군·구 (예: 부산진구). 현지인·여행 중 판정에 쓴다(전달서 7장)
  language text not null default 'ko',
  time_zone text not null default 'Asia/Seoul',
  trust_score numeric(3, 2),   -- 0~5, 소비자 평가가 없으면 null = '점수 없음'. 서버에서만 계산
  trust_components jsonb,      -- 신뢰 점수 구성값 A·B·C
  sanction_level smallint not null default 0 check (sanction_level between 0 and 4),
  optional_info jsonb,         -- 선택 정보(아이 나이·가족 구성 등). 별도 동의 뒤에만 저장
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table public.profiles enable row level security;

-- 가입하면 profiles 행을 자동으로 만든다. 휴대폰 인증으로 가입했으면 인증 시각도 넣는다.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone_verified_at)
  values (new.id, new.phone_confirmed_at)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 휴대폰 인증이 나중에 끝나도 인증 시각을 맞춘다.
create or replace function public.handle_user_phone_confirmed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.phone_confirmed_at is distinct from old.phone_confirmed_at then
    update public.profiles set phone_verified_at = new.phone_confirmed_at where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_phone_confirmed on auth.users;
create trigger on_auth_user_phone_confirmed
  after update of phone_confirmed_at on auth.users
  for each row execute function public.handle_user_phone_confirmed();

-- updated_at 자동 갱신
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- RLS: 로그인한 사람은 지워지지 않은 프로필을 볼 수 있다(작성자 프로필 화면용).
-- 주의(전달서 1장): 정책 안에서 profiles를 다시 select하지 않는다(무한 재귀 42P17).
drop policy if exists "profiles_select_active" on public.profiles;
create policy "profiles_select_active" on public.profiles
  for select to authenticated
  using (deleted_at is null);

-- RLS: 자기 프로필만 고칠 수 있다.
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 열 단위 권한: 사용자가 직접 고칠 수 있는 칸만 연다.
-- 신뢰 점수, 제재 단계, 계정 종류, 인증 시각은 서버만 바꾼다(전달서 7장 "점수 계산은 서버에서만").
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nickname, country, region_sido, region_sigungu, language, time_zone, optional_info)
  on public.profiles to authenticated;

-- 2) 동의 기록 ----------------------------------------------------------------
-- 동의 종류: terms(이용약관), privacy(개인정보), location(위치기반서비스), age14(만 14세 이상),
-- sensitive(건강 등 민감정보, 전달서 9장), marketing(선택)
create table if not exists public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  consent_type text not null
    check (consent_type in ('terms', 'privacy', 'location', 'age14', 'sensitive', 'marketing')),
  version text not null,                 -- 동의한 약관 버전 (예: 2026-12-draft)
  agreed_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create index if not exists consents_user_idx on public.consents (user_id, consent_type);

alter table public.consents enable row level security;

drop policy if exists "consents_select_own" on public.consents;
create policy "consents_select_own" on public.consents
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "consents_insert_own" on public.consents;
create policy "consents_insert_own" on public.consents
  for insert to authenticated
  with check (user_id = auth.uid() and withdrawn_at is null);

-- 동의 철회는 withdrawn_at만 채울 수 있다. 기록은 지우지 않는다.
drop policy if exists "consents_withdraw_own" on public.consents;
create policy "consents_withdraw_own" on public.consents
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke insert, update, delete on public.consents from anon, authenticated;
grant select on public.consents to authenticated;
grant insert (consent_type, version, user_id) on public.consents to authenticated;
grant update (withdrawn_at) on public.consents to authenticated;
