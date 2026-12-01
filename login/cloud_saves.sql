-- 나의 야구 인생: 계정 저장 (구글·네이버 로그인) — Supabase SQL Editor에 통째로 붙여 넣고 Run
create table if not exists public.cloud_saves (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot_id    text not null check (char_length(slot_id) between 1 and 40),
  name       text not null default '' check (char_length(name) <= 60),
  summary    jsonb not null default '{}'::jsonb,
  data       text not null check (char_length(data) <= 600000),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot_id)
);

alter table public.cloud_saves enable row level security;

drop policy if exists "cloud_saves own select" on public.cloud_saves;
drop policy if exists "cloud_saves own insert" on public.cloud_saves;
drop policy if exists "cloud_saves own update" on public.cloud_saves;
drop policy if exists "cloud_saves own delete" on public.cloud_saves;
create policy "cloud_saves own select" on public.cloud_saves for select to authenticated using (user_id = (select auth.uid()));
create policy "cloud_saves own insert" on public.cloud_saves for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cloud_saves own update" on public.cloud_saves for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cloud_saves own delete" on public.cloud_saves for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.cloud_saves from anon;
grant select, insert, update, delete on public.cloud_saves to authenticated;

-- 한 사람당 커리어 30개까지 (같은 슬롯 덮어쓰기는 괜찮음)
create or replace function public.cloud_saves_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.cloud_saves where user_id = new.user_id and slot_id <> new.slot_id) >= 30 then
    raise exception 'too many saves';
  end if;
  return new;
end $$;
drop trigger if exists cloud_saves_limit on public.cloud_saves;
create trigger cloud_saves_limit before insert on public.cloud_saves for each row execute function public.cloud_saves_limit();

-- 계정 닉네임 (계정마다 하나 · 대소문자 상관없이 겹치면 안 됨)
create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 12 and nickname ~ '^[가-힣a-zA-Z0-9_]+$'),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_nickname_uq on public.profiles (lower(nickname));
alter table public.profiles enable row level security;
drop policy if exists "profiles own select" on public.profiles;
drop policy if exists "profiles own insert" on public.profiles;
drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own select" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "profiles own insert" on public.profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "profiles own update" on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

-- 계정 삭제 (구글 플레이 정책: 계정을 만들 수 있으면 앱 안에서 계정 삭제도 가능해야 함)
-- 로그인한 본인만 자기 계정을 지움 · 저장·닉네임도 같이 지워짐 (on delete cascade)
drop policy if exists "profiles own delete" on public.profiles;
create policy "profiles own delete" on public.profiles for delete to authenticated using (user_id = (select auth.uid()));
grant delete on public.profiles to authenticated;
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
