-- 이 파일이 하는 일: 4단계(앱 카메라)에 필요한 사진 저장소(Storage 버킷)와 captures 테이블, RLS 정책.
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 Run 한다. 여러 번 실행해도 된다.
-- 전달서 7장 인증: 촬영은 앱 카메라로만, 촬영 시각은 서버 시각, 위치는 촬영 순간 좌표와 정확도를 함께 저장.

-- 1) 사진 저장소: 비공개 버킷. 사용자마다 자기 폴더(<사용자 id>/...)에만 올릴 수 있다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('captures', 'captures', false, 10485760, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg'];

drop policy if exists "captures_upload_own_folder" on storage.objects;
create policy "captures_upload_own_folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "captures_read_own_folder" on storage.objects;
create policy "captures_read_own_folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
-- 수정·삭제 정책은 만들지 않는다: 한 번 올린 촬영본은 사용자가 바꿀 수 없다(인증 근거 보존).

-- 2) 촬영 기록 ---------------------------------------------------------------
create table if not exists public.captures (
  id uuid primary key default gen_random_uuid(),
  captured_by uuid not null default auth.uid() references public.profiles (id),
  storage_path text not null unique,              -- captures 버킷 안 경로: <사용자 id>/<파일>.jpg
  recorded_at timestamptz not null default now(), -- 서버 시각. 사용자가 넣을 수 없다(열 권한)
  device_time timestamptz,                        -- 폰 시각(참고용, 서버 시각과 차이로 이상 패턴 확인)
  latitude double precision,
  longitude double precision,
  location_accuracy_m real,                       -- 위치 정확도(미터)
  location_status text not null default 'ok'
    check (location_status in ('ok', 'denied', 'unavailable')), -- 위치를 못 얻은 이유
  purpose text not null default 'verification'
    check (purpose in ('verification', 'review_photo', 'comment_evidence')),
  target_id uuid references public.targets (id),  -- 어느 대상 앞에서 찍었는지(알면)
  width smallint,
  height smallint,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists captures_owner_idx on public.captures (captured_by, recorded_at desc);

alter table public.captures enable row level security;

-- 저장소에 실제로 본인이 올린 파일이 있어야 촬영 기록을 만들 수 있다.
create or replace function public.check_capture_file()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
begin
  if split_part(new.storage_path, '/', 1) <> auth.uid()::text then
    raise exception 'capture path must be in your own folder';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'captures' and name = new.storage_path and owner_id = auth.uid()::text
  ) then
    raise exception 'capture file not found in storage';
  end if;
  new.recorded_at := now(); -- 어떤 경우에도 서버 시각
  return new;
end;
$$;

drop trigger if exists captures_check_file on public.captures;
create trigger captures_check_file
  before insert on public.captures
  for each row execute function public.check_capture_file();

drop policy if exists "captures_insert_own" on public.captures;
create policy "captures_insert_own" on public.captures
  for insert to authenticated
  with check (captured_by = auth.uid());

drop policy if exists "captures_select_own" on public.captures;
create policy "captures_select_own" on public.captures
  for select to authenticated
  using (captured_by = auth.uid() and deleted_at is null);

revoke insert, update, delete on public.captures from anon, authenticated;
grant select on public.captures to authenticated;
grant insert (storage_path, device_time, latitude, longitude, location_accuracy_m, location_status,
  purpose, target_id, width, height) on public.captures to authenticated;
