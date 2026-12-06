-- 12/4 클럽하우스 '내 팀 전력' 순위 (구글 로그인 · 계정당 1팀 · 자동 갱신)
-- 12/6 팀 로고(lg) 칸 추가 · 여러 번 실행해도 안전
create table if not exists public.team_records (
  user_id uuid primary key references auth.users(id) on delete cascade,
  team_name text not null check (char_length(team_name) between 1 and 12),
  city text check (char_length(city) <= 8),
  mgr text check (char_length(mgr) <= 12),
  c1 text check (c1 ~ '^#[0-9a-fA-F]{6}$'),
  c2 text check (c2 ~ '^#[0-9a-fA-F]{6}$'),
  ovr int not null check (ovr between 0 and 120),
  lineup int, sp int, pen int, bench int,
  n int not null check (n between 0 and 26),
  roster jsonb not null default '[]'::jsonb check (pg_column_size(roster) < 120000),
  updated_at timestamptz not null default now()
);
alter table public.team_records add column if not exists lg int check (lg between 0 and 99);
create index if not exists team_records_ovr_idx on public.team_records (ovr desc, updated_at asc);
alter table public.team_records enable row level security;
drop policy if exists team_read on public.team_records;
create policy team_read on public.team_records for select using (true);
drop policy if exists team_ins on public.team_records;
create policy team_ins on public.team_records for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists team_upd on public.team_records;
create policy team_upd on public.team_records for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select on public.team_records to anon, authenticated;
grant insert, update on public.team_records to authenticated;
notify pgrst, 'reload schema';
