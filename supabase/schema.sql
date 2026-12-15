-- ============================================================================
-- HanWord: Hệ thống học từ vựng tiếng Hàn (Supabase PostgreSQL Schema + RLS)
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Bảng profiles (mở rộng thông tin người dùng từ auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Học viên',
  daily_goal integer not null default 15 check (daily_goal >= 1 and daily_goal <= 200),
  streak_count integer not null default 0,
  last_study_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bảng decks (bộ từ vựng / chủ đề)
create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  title_ko text not null default '',
  description text not null default '',
  level text not null default 'TOPIK I',
  color text not null default 'indigo',
  created_at timestamptz not null default now()
);

-- 3. Bảng words (danh sách từ vựng trong mỗi bộ)
create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_id uuid not null references public.decks(id) on delete cascade,
  hangul text not null,
  hanja text not null default '',
  romanization text not null default '',
  meaning_vi text not null,
  part_of_speech text not null default 'Danh từ',
  example_ko text not null default '',
  example_vi text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 4. Bảng study_progress (tiến độ học & thuật toán lặp lại ngắt quãng SRS)
create table if not exists public.study_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  word_id uuid not null references public.words(id) on delete cascade,
  status text not null default 'new' check (status in ('new', 'learning', 'mastered')),
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  next_review_at timestamptz not null default now(),
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, word_id)
);

-- 5. Bảng study_logs (nhật ký ôn tập theo ngày để tính mục tiêu & chuỗi streak)
create table if not exists public.study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  studied_date date not null default current_date,
  words_reviewed integer not null default 0,
  correct_answers integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, studied_date)
);

-- Indexes tối ưu truy vấn & khóa ngoại
create index if not exists idx_decks_user_id on public.decks(user_id);
create index if not exists idx_words_user_id on public.words(user_id);
create index if not exists idx_words_deck_id on public.words(deck_id);
create index if not exists idx_study_progress_word_id on public.study_progress(word_id);
create index if not exists idx_study_progress_user_due on public.study_progress(user_id, next_review_at);
create index if not exists idx_study_logs_user_date on public.study_logs(user_id, studied_date);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.decks enable row level security;
alter table public.words enable row level security;
alter table public.study_progress enable row level security;
alter table public.study_logs enable row level security;

-- Policies cho profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Policies cho decks
drop policy if exists "decks_all_own" on public.decks;
create policy "decks_all_own" on public.decks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Policies cho words
drop policy if exists "words_all_own" on public.words;
create policy "words_all_own" on public.words
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Policies cho study_progress
drop policy if exists "study_progress_all_own" on public.study_progress;
create policy "study_progress_all_own" on public.study_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Policies cho study_logs
drop policy if exists "study_logs_all_own" on public.study_logs;
create policy "study_logs_all_own" on public.study_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- Trigger tự động tạo profile khi người dùng đăng ký tài khoản mới
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(new.email, 'Học viên'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
