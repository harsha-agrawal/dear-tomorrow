-- Cloud save: one private snapshot per signed-in person. Free-tier friendly.
-- Run in the Supabase SQL editor. Safe to run more than once.

create table if not exists public.sync_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  -- keeps one person from filling the free 500 MB database
  constraint sync_snapshots_size check (pg_column_size(data) < 5000000)
);

alter table public.sync_snapshots enable row level security;

drop policy if exists "own snapshot: read" on public.sync_snapshots;
drop policy if exists "own snapshot: insert" on public.sync_snapshots;
drop policy if exists "own snapshot: update" on public.sync_snapshots;
drop policy if exists "own snapshot: delete" on public.sync_snapshots;

create policy "own snapshot: read" on public.sync_snapshots for select to authenticated using ((select auth.uid()) = user_id);
create policy "own snapshot: insert" on public.sync_snapshots for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own snapshot: update" on public.sync_snapshots for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own snapshot: delete" on public.sync_snapshots for delete to authenticated using ((select auth.uid()) = user_id);

-- Nothing for anonymous visitors.
revoke all on public.sync_snapshots from anon;
grant select, insert, update, delete on public.sync_snapshots to authenticated;

-- Lets a person delete their own account (and, by cascade, their snapshot).
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
