-- ============================================================
-- Tracke — Supabase PostgreSQL Schema & Row Level Security
-- Run this SQL once in your Supabase SQL Editor.
-- ============================================================

-- 1. User settings (Goal target, theme preference, etc.)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goal_name text not null default 'MacBook',
  goal_target numeric(12, 2) not null default 100000 check (goal_target > 0),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  updated_at timestamptz not null default now()
);

-- 2. Transactions (Single account pool, 100% manual entries)
-- Client generates UUIDs so offline-first sync is idempotent.
create table if not exists public.transactions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('saved', 'spent', 'income')),
  amount numeric(12, 2) not null check (amount > 0),
  note text not null default '',
  category text not null default 'General',
  occurred_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, occurred_on desc, created_at desc);

-- 3. Monthly category budgets
create table if not exists public.budgets (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0),
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

-- ============================================================
-- Row Level Security (strict per-user isolation)
-- ============================================================
alter table public.user_settings enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- user_settings policies
drop policy if exists "settings_select_own" on public.user_settings;
create policy "settings_select_own" on public.user_settings
  for select using (auth.uid() = user_id);

drop policy if exists "settings_insert_own" on public.user_settings;
create policy "settings_insert_own" on public.user_settings
  for insert with check (auth.uid() = user_id);

drop policy if exists "settings_update_own" on public.user_settings;
create policy "settings_update_own" on public.user_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- transactions policies
drop policy if exists "tx_select_own" on public.transactions;
create policy "tx_select_own" on public.transactions
  for select using (auth.uid() = user_id);

drop policy if exists "tx_insert_own" on public.transactions;
create policy "tx_insert_own" on public.transactions
  for insert with check (auth.uid() = user_id);

drop policy if exists "tx_update_own" on public.transactions;
create policy "tx_update_own" on public.transactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tx_delete_own" on public.transactions;
create policy "tx_delete_own" on public.transactions
  for delete using (auth.uid() = user_id);

-- budgets policies
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own" on public.budgets
  for select using (auth.uid() = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own" on public.budgets
  for insert with check (auth.uid() = user_id);

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own" on public.budgets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own" on public.budgets
  for delete using (auth.uid() = user_id);

-- ============================================================
-- 4. 3-Person Live Shared Expense Splitter
--    (Completely separate from personal MacBook & Overall meters)
-- ============================================================

-- Shared group: owner adds the other 2 login emails to collaborate live.
create table if not exists public.split_groups (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  members jsonb not null default '["You", "Friend 1", "Friend 2"]'::jsonb,
  member_emails jsonb not null default '["", "", ""]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Keep legacy split_settings for backwards compatibility
create table if not exists public.split_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  members jsonb not null default '["You", "Friend 1", "Friend 2"]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.split_expenses (
  id uuid primary key,
  group_id uuid references public.split_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'settlement')),
  title text not null default '',
  amount numeric(12, 2) not null check (amount > 0),
  paid_by smallint not null check (paid_by in (0, 1, 2)),
  split_mode text not null default 'equal' check (split_mode in ('equal', 'custom')),
  shares jsonb not null, -- array of 3 numeric amounts [s0, s1, s2]
  occurred_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe migration if split_expenses was already created without group_id
alter table public.split_expenses
  add column if not exists group_id uuid references public.split_groups(id) on delete cascade;

create index if not exists idx_split_expenses_group_date
  on public.split_expenses (group_id, occurred_on desc, created_at desc);

create index if not exists idx_split_expenses_user_date
  on public.split_expenses (user_id, occurred_on desc, created_at desc);

-- Helper function: true if the signed-in user owns the group OR their email is listed in member_emails
create or replace function public.is_split_group_member(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.split_groups g
    where g.id = gid
      and (
        g.owner_id = auth.uid()
        or g.member_emails ? lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

alter table public.split_groups enable row level security;
alter table public.split_settings enable row level security;
alter table public.split_expenses enable row level security;

-- split_groups policies (owner + invited emails can view; owner manages members)
drop policy if exists "split_groups_select_member" on public.split_groups;
create policy "split_groups_select_member" on public.split_groups
  for select using (
    owner_id = auth.uid()
    or member_emails ? lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "split_groups_insert_owner" on public.split_groups;
create policy "split_groups_insert_owner" on public.split_groups
  for insert with check (owner_id = auth.uid());

drop policy if exists "split_groups_update_owner" on public.split_groups;
create policy "split_groups_update_owner" on public.split_groups
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "split_groups_delete_owner" on public.split_groups;
create policy "split_groups_delete_owner" on public.split_groups
  for delete using (owner_id = auth.uid());

-- split_settings policies (legacy own-row)
drop policy if exists "split_settings_select_own" on public.split_settings;
create policy "split_settings_select_own" on public.split_settings
  for select using (auth.uid() = user_id);

drop policy if exists "split_settings_insert_own" on public.split_settings;
create policy "split_settings_insert_own" on public.split_settings
  for insert with check (auth.uid() = user_id);

drop policy if exists "split_settings_update_own" on public.split_settings;
create policy "split_settings_update_own" on public.split_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- split_expenses policies (any member of the shared group can collaborate live)
drop policy if exists "split_expenses_select_own" on public.split_expenses;
drop policy if exists "split_expenses_select_member" on public.split_expenses;
create policy "split_expenses_select_member" on public.split_expenses
  for select using (
    auth.uid() = user_id
    or (group_id is not null and public.is_split_group_member(group_id))
  );

drop policy if exists "split_expenses_insert_own" on public.split_expenses;
drop policy if exists "split_expenses_insert_member" on public.split_expenses;
create policy "split_expenses_insert_member" on public.split_expenses
  for insert with check (
    auth.uid() = user_id
    and (group_id is null or public.is_split_group_member(group_id))
  );

drop policy if exists "split_expenses_update_own" on public.split_expenses;
drop policy if exists "split_expenses_update_member" on public.split_expenses;
create policy "split_expenses_update_member" on public.split_expenses
  for update using (
    auth.uid() = user_id
    or (group_id is not null and public.is_split_group_member(group_id))
  );

drop policy if exists "split_expenses_delete_own" on public.split_expenses;
drop policy if exists "split_expenses_delete_member" on public.split_expenses;
create policy "split_expenses_delete_member" on public.split_expenses
  for delete using (
    auth.uid() = user_id
    or (group_id is not null and public.is_split_group_member(group_id))
  );

-- Enable live Realtime updates for shared split tables (safe if re-run)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'split_groups'
  ) then
    alter publication supabase_realtime add table public.split_groups;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'split_expenses'
  ) then
    alter publication supabase_realtime add table public.split_expenses;
  end if;
end $$;
