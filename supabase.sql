-- ============================================================
-- Tabunganku — setup tabel "savings" + keamanan per-akun (RLS)
-- Jalankan sekali di Supabase: SQL Editor -> New query -> paste -> Run
-- ============================================================

-- 1) Pastikan tabel ada dengan struktur yang benar
create table if not exists public.savings (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2) Beri hak akses ke user yang sudah login (role: authenticated)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.savings to authenticated;

-- 3) Aktifkan keamanan per-baris (tiap user cuma bisa barisnya sendiri)
alter table public.savings enable row level security;

-- 4) Buat ulang kebijakan akses (aman dijalankan berkali-kali)
drop policy if exists "savings_select_own" on public.savings;
drop policy if exists "savings_insert_own" on public.savings;
drop policy if exists "savings_update_own" on public.savings;
drop policy if exists "savings_delete_own" on public.savings;

create policy "savings_select_own" on public.savings
  for select to authenticated using (auth.uid() = user_id);

create policy "savings_insert_own" on public.savings
  for insert to authenticated with check (auth.uid() = user_id);

create policy "savings_update_own" on public.savings
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "savings_delete_own" on public.savings
  for delete to authenticated using (auth.uid() = user_id);
