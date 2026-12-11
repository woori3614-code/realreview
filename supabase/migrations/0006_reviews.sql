-- 이 파일이 하는 일: 6단계(후기 작성)에 필요한 reviews, review_features, review_followups, review_photos
-- 테이블과 후기 쓰기·고치기·지우기·이어 붙이기 함수, RLS 정책.
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 Run 한다. 여러 번 실행해도 된다.
-- 전달서 7장 후기 작성 규칙:
--  - 한 대상에 작성자 1명당 후기 1개. 다시 방문하면 이어 붙인 후기(점수 미반영)
--  - 수정은 작성 후 10일 이내, 소비자 평가가 하나도 없을 때만
--  - 삭제하면 본문은 숨기되 평가·점수 반영은 유지, 삭제 후 다시 쓸 수 있음
--  - 단점 입력은 필수가 아님. 가게·브랜드 계정은 후기를 쓸 수 없음(3장 평가 사슬)

insert into public.app_settings (key, value, description) values
  ('review_edit_days', '10', '후기 수정 가능 기간(일)')
on conflict (key) do nothing;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id),
  target_id uuid not null references public.targets (id),
  verification_id uuid not null unique references public.verifications (id),
  rating smallint not null check (rating between 1 and 5),
  headline text not null check (char_length(headline) between 2 and 60), -- 한 줄 평
  body text check (char_length(body) <= 5000),
  pros text check (char_length(pros) <= 1000),
  cons text check (char_length(cons) <= 1000),                         -- 단점(선택)
  visit_info jsonb not null default '{}',   -- 방문 시각·1인 가격(영수증), 웨이팅(타이머), 인원
  is_sponsored boolean not null default false,                         -- 협찬(2차: 앱 표준 계약만)
  is_local boolean,                                                    -- 현지인(true)·여행 중(false)
  language text not null default 'ko',
  editable_until timestamptz not null,
  locked_at timestamptz,                    -- 소비자 평가가 달리면 잠김(8단계에서 자동)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 지우지 않은 후기는 작성자·대상당 하나. 지운 뒤에는 다시 쓸 수 있다.
create unique index if not exists reviews_one_per_target
  on public.reviews (author_id, target_id) where deleted_at is null;
create index if not exists reviews_target_idx on public.reviews (target_id, created_at desc);

create table if not exists public.review_features (
  review_id uuid not null references public.reviews (id) on delete cascade,
  feature_key text not null,
  stance text not null check (stance in ('pro', 'con', 'mention')), -- 장점/단점/언급만
  primary key (review_id, feature_key)
);

create table if not exists public.review_followups (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id),
  body text not null check (char_length(body) between 2 and 3000),
  verification_id uuid references public.verifications (id), -- 재방문 인증(있으면)
  days_since_first integer,                                   -- 첫 후기 후 경과일
  created_at timestamptz not null default now()
);

create table if not exists public.review_photos (
  review_id uuid not null references public.reviews (id) on delete cascade,
  capture_id uuid not null unique references public.captures (id),
  sort_order smallint not null default 0,
  primary key (review_id, capture_id)
);

drop trigger if exists reviews_touch_updated_at on public.reviews;
create trigger reviews_touch_updated_at before update on public.reviews
  for each row execute function public.touch_updated_at();

-- RLS: 누구나 지워지지 않은 후기와 그 특징·이어 붙인 후기·사진 목록을 본다.
alter table public.reviews enable row level security;
alter table public.review_features enable row level security;
alter table public.review_followups enable row level security;
alter table public.review_photos enable row level security;

drop policy if exists "reviews_select_active" on public.reviews;
create policy "reviews_select_active" on public.reviews for select to anon, authenticated
  using (deleted_at is null);
drop policy if exists "review_features_select" on public.review_features;
create policy "review_features_select" on public.review_features for select to anon, authenticated
  using (exists (select 1 from public.reviews r where r.id = review_id and r.deleted_at is null));
drop policy if exists "review_followups_select" on public.review_followups;
create policy "review_followups_select" on public.review_followups for select to anon, authenticated
  using (exists (select 1 from public.reviews r where r.id = review_id and r.deleted_at is null));
drop policy if exists "review_photos_select" on public.review_photos;
create policy "review_photos_select" on public.review_photos for select to anon, authenticated
  using (exists (select 1 from public.reviews r where r.id = review_id and r.deleted_at is null));

revoke insert, update, delete on public.reviews, public.review_features, public.review_followups,
  public.review_photos from anon, authenticated;
grant select on public.reviews, public.review_features, public.review_followups, public.review_photos
  to anon, authenticated;

-- 후기 사진은 로그인한 누구나 볼 수 있다(지워지지 않은 후기에 붙은 것만).
drop policy if exists "captures_read_review_photos" on storage.objects;
create policy "captures_read_review_photos" on storage.objects for select to authenticated
  using (bucket_id = 'captures' and exists (
    select 1 from public.review_photos p
    join public.captures c on c.id = p.capture_id
    join public.reviews r on r.id = p.review_id
    where c.storage_path = name and r.deleted_at is null));

-- 후기에 붙은 사진의 촬영 기록도 로그인한 누구나 본다(사진 경로를 알아야 보여줄 수 있어서).
drop policy if exists "captures_select_review_photos" on public.captures;
create policy "captures_select_review_photos" on public.captures for select to authenticated
  using (purpose = 'review_photo' and exists (
    select 1 from public.review_photos p join public.reviews r on r.id = p.review_id
    where p.capture_id = captures.id and r.deleted_at is null));

-- 특징 목록 검사: 분야 템플릿에 있는 키만, stance는 pro/con/mention
create or replace function public.save_review_features(p_review_id uuid, p_category_id smallint, p_features jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
begin
  delete from public.review_features where review_id = p_review_id;
  for item in select * from jsonb_array_elements(coalesce(p_features, '[]'::jsonb)) loop
    if exists (select 1 from public.categories c, jsonb_array_elements(c.features) f
               where c.id = p_category_id and f->>'key' = item->>'key')
       and item->>'stance' in ('pro', 'con', 'mention') then
      insert into public.review_features (review_id, feature_key, stance)
      values (p_review_id, item->>'key', item->>'stance')
      on conflict (review_id, feature_key) do update set stance = excluded.stance;
    end if;
  end loop;
end;
$$;
revoke all on function public.save_review_features(uuid, smallint, jsonb) from public, anon, authenticated;

-- 후기 쓰기 -------------------------------------------------------------------
create or replace function public.create_review(
  p_verification_id uuid, p_rating smallint, p_headline text, p_body text, p_pros text, p_cons text,
  p_waiting_minutes integer, p_features jsonb, p_photo_capture_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  ver public.verifications;
  tgt public.targets;
  me public.profiles;
  new_id uuid;
  info jsonb := '{}';
  paid_at text;
  amount numeric;
  i integer := 0;
  cap_id uuid;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.account_type <> 'general' then raise exception 'only general accounts can write reviews'; end if;
  if me.sanction_level >= 3 then raise exception 'account suspended'; end if;

  select * into ver from public.verifications
  where id = p_verification_id and user_id = auth.uid() and status = 'passed';
  if not found then raise exception 'verification not found'; end if;
  if exists (select 1 from public.reviews where verification_id = ver.id) then
    raise exception 'verification already used';
  end if;
  if exists (select 1 from public.reviews where author_id = auth.uid() and target_id = ver.target_id
             and deleted_at is null) then
    raise exception 'review_exists'; -- 화면은 이어 붙인 후기로 보낸다
  end if;
  select * into tgt from public.targets where id = ver.target_id;

  -- 방문 정보: 영수증에서 결제 일시·1인 가격, 타이머에서 웨이팅, 인증에서 인원(전달서 7장)
  paid_at := ver.ocr_result->>'paid_at';
  amount := nullif(ver.ocr_result->>'total_amount', '')::numeric;
  info := jsonb_strip_nulls(jsonb_build_object(
    'visited_at', coalesce(paid_at, to_char(ver.created_at at time zone 'Asia/Seoul', 'YYYY-MM-DD"T"HH24:MI:SS')),
    'party_size', ver.party_size,
    'price_per_person', case when amount is not null then round(amount / greatest(coalesce(ver.party_size, 1), 1)) end,
    'waiting_minutes', case when p_waiting_minutes between 0 and 600 then p_waiting_minutes end,
    'verification_level', ver.level));

  insert into public.reviews (author_id, target_id, verification_id, rating, headline, body, pros, cons,
    visit_info, is_local, editable_until)
  values (auth.uid(), ver.target_id, ver.id, p_rating, trim(p_headline), nullif(trim(p_body), ''),
    nullif(trim(p_pros), ''), nullif(trim(p_cons), ''), info,
    case when me.region_sigungu is null or tgt.address is null then null
         else tgt.address like '%' || me.region_sigungu || '%' end,
    now() + make_interval(days => public.setting_number('review_edit_days')::int))
  returning id into new_id;

  perform public.save_review_features(new_id, tgt.category_id, p_features);

  foreach cap_id in array coalesce(p_photo_capture_ids, '{}') loop
    if exists (select 1 from public.captures where id = cap_id and captured_by = auth.uid()
               and purpose = 'review_photo') then
      insert into public.review_photos (review_id, capture_id, sort_order) values (new_id, cap_id, i)
      on conflict do nothing;
      i := i + 1;
    end if;
  end loop;
  return new_id;
end;
$$;

-- 후기 고치기: 10일 이내, 잠기지 않았을 때만
create or replace function public.update_review(
  p_review_id uuid, p_rating smallint, p_headline text, p_body text, p_pros text, p_cons text,
  p_features jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  rev public.reviews;
begin
  select * into rev from public.reviews where id = p_review_id and author_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'review not found'; end if;
  if rev.locked_at is not null then raise exception 'review_locked'; end if;
  if now() > rev.editable_until then raise exception 'edit_period_over'; end if;
  update public.reviews set rating = p_rating, headline = trim(p_headline), body = nullif(trim(p_body), ''),
    pros = nullif(trim(p_pros), ''), cons = nullif(trim(p_cons), '')
  where id = p_review_id;
  perform public.save_review_features(p_review_id,
    (select category_id from public.targets where id = rev.target_id), p_features);
end;
$$;

-- 후기 지우기: 본문만 숨긴다(소프트 삭제). 평가·점수 기록은 남는다.
create or replace function public.delete_review(p_review_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.reviews set deleted_at = now()
  where id = p_review_id and author_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'review not found'; end if;
end;
$$;

-- 이어 붙인 후기: 같은 대상에 다시 방문했을 때. 점수에 넣지 않는다.
create or replace function public.add_review_followup(p_review_id uuid, p_body text, p_verification_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  rev public.reviews;
  new_id uuid;
begin
  select * into rev from public.reviews where id = p_review_id and author_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'review not found'; end if;
  if p_verification_id is not null and not exists (
    select 1 from public.verifications where id = p_verification_id and user_id = auth.uid()
      and target_id = rev.target_id and status = 'passed') then
    raise exception 'verification not found';
  end if;
  insert into public.review_followups (review_id, body, verification_id, days_since_first)
  values (p_review_id, trim(p_body), p_verification_id, extract(day from now() - rev.created_at)::int)
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.create_review(uuid, smallint, text, text, text, text, integer, jsonb, uuid[]) from public, anon;
revoke all on function public.update_review(uuid, smallint, text, text, text, text, jsonb) from public, anon;
revoke all on function public.delete_review(uuid) from public, anon;
revoke all on function public.add_review_followup(uuid, text, uuid) from public, anon;
grant execute on function public.create_review(uuid, smallint, text, text, text, text, integer, jsonb, uuid[]) to authenticated;
grant execute on function public.update_review(uuid, smallint, text, text, text, text, jsonb) to authenticated;
grant execute on function public.delete_review(uuid) to authenticated;
grant execute on function public.add_review_followup(uuid, text, uuid) to authenticated;
