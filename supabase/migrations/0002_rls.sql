-- Row-level security. Every table is closed by default; policies open only what is intended.

alter table public.profiles   enable row level security;
alter table public.boards     enable row level security;
alter table public.memories   enable row level security;
alter table public.postcards  enable row level security;
alter table public.letters    enable row level security;
alter table public.wishes     enable row level security;
alter table public.reactions  enable row level security;
alter table public.reports    enable row level security;
alter table public.moderators enable row level security;

create or replace function public.is_moderator() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.moderators where user_id = auth.uid());
$$;

-- Personal data: only the owner, nothing public.
create policy profiles_own  on public.profiles  for all to authenticated using (id = auth.uid())    with check (id = auth.uid());
create policy boards_own    on public.boards    for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy memories_own  on public.memories  for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy postcards_own on public.postcards for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

-- Letters: owners may create, list (without the body), and delete. They may NOT update, so open_on cannot be moved earlier.
create policy letters_select on public.letters for select to authenticated using (owner = auth.uid());
create policy letters_insert on public.letters for insert to authenticated with check (owner = auth.uid() and open_on > current_date);
create policy letters_delete on public.letters for delete to authenticated using (owner = auth.uid());

-- The body is never readable through the table API. The only way to read it is open_letter() below.
revoke all on public.letters from anon, authenticated;
grant select (id, owner, title, stationery, signature, sealed_on, open_on, opened_at, created_at) on public.letters to authenticated;
grant insert (title, body, stationery, signature, open_on) on public.letters to authenticated;
grant delete on public.letters to authenticated;

alter table public.letters alter column owner set default auth.uid();

create or replace function public.open_letter(letter_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  l public.letters;
begin
  select * into l from public.letters where id = letter_id and owner = auth.uid();
  if not found then
    raise exception 'Letter not found' using errcode = 'P0002';
  end if;
  if l.open_on > current_date then
    raise exception 'This letter is sealed until %', l.open_on using errcode = 'P0001';
  end if;
  update public.letters set opened_at = coalesce(opened_at, now()) where id = letter_id;
  return l.body;
end $$;
revoke all on function public.open_letter(uuid) from public, anon;
grant execute on function public.open_letter(uuid) to authenticated;

-- Wishes: anyone signed in may submit their own (always pending, never self-approved).
create policy wishes_insert on public.wishes for insert to authenticated
  with check (owner = auth.uid() and status = 'pending');
-- Readers see only approved wishes whose author consented, plus their own.
create policy wishes_select on public.wishes for select to authenticated
  using ((status = 'approved' and consent_public) or owner = auth.uid() or public.is_moderator());
create policy wishes_delete on public.wishes for delete to authenticated using (owner = auth.uid() or public.is_moderator());
-- Only moderators change status. Authors cannot update at all.
create policy wishes_moderate on public.wishes for update to authenticated
  using (public.is_moderator()) with check (public.is_moderator());
revoke update on public.wishes from authenticated;
grant update (status) on public.wishes to authenticated;

-- Reactions: add or remove your own, only on wishes you can see.
create policy reactions_own_select on public.reactions for select to authenticated using (owner = auth.uid());
create policy reactions_insert on public.reactions for insert to authenticated
  with check (owner = auth.uid() and exists (select 1 from public.wishes w where w.id = wish_id and w.status = 'approved' and w.consent_public));
create policy reactions_delete on public.reactions for delete to authenticated using (owner = auth.uid());

-- Reports: anyone signed in may file one; only moderators read them.
create policy reports_insert on public.reports for insert to authenticated with check (reporter = auth.uid());
create policy reports_select on public.reports for select to authenticated using (public.is_moderator());

-- The moderators table is managed from the Supabase dashboard (service role) only.
create policy moderators_self on public.moderators for select to authenticated using (user_id = auth.uid());
