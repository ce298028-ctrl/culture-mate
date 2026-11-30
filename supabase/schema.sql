-- 문화생활 메이트 · Supabase 데이터베이스 설정
-- Supabase 대시보드 → SQL Editor → New query 에 전부 붙여넣고 [Run] 한 번 누르면 끝.
-- 맨 아래 '관리자 등록' 줄의 이메일만 내 이메일로 바꿔 주세요.

-- ───────── 테이블 ─────────

create table if not exists public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  perf_id text not null,
  title text not null,
  poster text,
  venue text,
  period text,
  created_at timestamptz not null default now(),
  unique (user_id, perf_id)
);

create table if not exists public.schedules (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  perf_id text not null,
  title text not null,
  poster text,
  venue text,
  watch_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  perf_id text not null,
  title text not null,
  poster text,
  venue text,
  open_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  watched_on text,
  venue text,
  one_line text,
  card_text text not null,
  hashtags text[] not null default '{}',
  color text not null default '#5B3FD6',
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nickname text not null,
  category text not null,
  title text not null check (char_length(title) <= 60),
  body text not null check (char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

-- '이달의 공연' 제휴 할인 (대시보드 Table Editor에서 직접 추가)
create table if not exists public.deals (
  id bigint generated always as identity primary key,
  perf_id text,
  title text not null,
  poster text,
  venue text,
  discount text not null,
  link text,
  created_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete set null,
  page text,
  rating int not null check (rating between 1 and 5),
  liked_features text[] not null default '{}',
  comment text not null check (char_length(comment) <= 500),
  name text,
  quote_ok boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  email text primary key
);

-- 관리자인지 확인하는 함수
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where email = auth.jwt() ->> 'email');
$$;

-- ───────── 권한 (RLS) ─────────

alter table public.favorites enable row level security;
alter table public.schedules enable row level security;
alter table public.alerts    enable row level security;
alter table public.reviews   enable row level security;
alter table public.posts     enable row level security;
alter table public.deals     enable row level security;
alter table public.feedback  enable row level security;
alter table public.admins    enable row level security;

-- 내 것만 보고 쓰기
drop policy if exists "own favorites" on public.favorites;
create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own schedules" on public.schedules;
create policy "own schedules" on public.schedules for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own alerts" on public.alerts;
create policy "own alerts" on public.alerts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own reviews" on public.reviews;
create policy "own reviews" on public.reviews for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 커뮤니티: 누구나 읽기, 로그인하면 쓰기, 내 글만 삭제
drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select to anon, authenticated using (true);
drop policy if exists "posts write" on public.posts;
create policy "posts write" on public.posts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "posts delete" on public.posts;
create policy "posts delete" on public.posts for delete to authenticated using (user_id = auth.uid());

-- 제휴 할인: 누구나 읽기
drop policy if exists "deals read" on public.deals;
create policy "deals read" on public.deals for select to anon, authenticated using (true);

-- 피드백: 누구나 보내기, 관리자만 읽기
drop policy if exists "feedback insert" on public.feedback;
create policy "feedback insert" on public.feedback for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
drop policy if exists "feedback admin read" on public.feedback;
create policy "feedback admin read" on public.feedback for select to authenticated using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.favorites, public.schedules, public.alerts, public.reviews to authenticated;
grant select, insert, delete on public.posts to authenticated;
grant select on public.posts, public.deals to anon, authenticated;
grant insert on public.feedback to anon, authenticated;
grant select on public.feedback to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ───────── 티켓 사진 저장소 ─────────

insert into storage.buckets (id, name, public)
values ('tickets', 'tickets', true)
on conflict (id) do nothing;

drop policy if exists "upload own tickets" on storage.objects;
create policy "upload own tickets" on storage.objects for insert to authenticated
  with check (bucket_id = 'tickets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "delete own tickets" on storage.objects;
create policy "delete own tickets" on storage.objects for delete to authenticated
  using (bucket_id = 'tickets' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────── 관리자 등록 ─────────
-- 아래 이메일을 피드백 관리 화면을 볼 사람의 가입 이메일로 바꾸기
insert into public.admins (email) values ('ce298028@gmail.com') on conflict do nothing;
