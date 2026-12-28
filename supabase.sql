-- Tabunganku: tabel data per pengguna + Row Level Security.
-- Jalankan di Supabase: SQL Editor -> New query -> tempel -> Run.

create table if not exists public.savings (
  user_id uuid references auth.users(id) on delete cascade primary key,
  data jsonb not null default '{"pots":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.savings enable row level security;

drop policy if exists "savings_select_own" on public.savings;
drop policy if exists "savings_insert_own" on public.savings;
drop policy if exists "savings_update_own" on public.savings;
drop policy if exists "savings_delete_own" on public.savings;

create policy "savings_select_own" on public.savings
  for select using (auth.uid() = user_id);

create policy "savings_insert_own" on public.savings
  for insert with check (auth.uid() = user_id);

create policy "savings_update_own" on public.savings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "savings_delete_own" on public.savings
  for delete using (auth.uid() = user_id);
