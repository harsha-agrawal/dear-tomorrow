-- Storage, abuse limits and account deletion.

-- Private photo bucket: 5 MB per file, images only, one folder per user.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('user-photos', 'user-photos', false, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/webp','image/jpeg','image/png'];

create policy photos_select_own on storage.objects for select to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'user-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'user-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Rate limits and quotas, enforced in the database so a modified client cannot skip them.
create or replace function public.enforce_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  if tg_table_name = 'wishes' then
    select count(*) into n from public.wishes where owner = new.owner and created_at > now() - interval '1 hour';
    if n >= 5 then raise exception 'Too many wishes this hour. Try again later.' using errcode = 'P0001'; end if;
  elsif tg_table_name = 'reports' then
    select count(*) into n from public.reports where reporter = new.reporter and created_at > now() - interval '1 hour';
    if n >= 20 then raise exception 'Too many reports this hour.' using errcode = 'P0001'; end if;
  elsif tg_table_name = 'boards' then
    select count(*) into n from public.boards where owner = new.owner;
    if n >= 20 then raise exception 'Board limit reached (20).' using errcode = 'P0001'; end if;
  elsif tg_table_name = 'memories' then
    select count(*) into n from public.memories where owner = new.owner;
    if n >= 200 then raise exception 'Memory limit reached (200).' using errcode = 'P0001'; end if;
  elsif tg_table_name = 'letters' then
    select count(*) into n from public.letters where owner = new.owner;
    if n >= 50 then raise exception 'Letter limit reached (50).' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;

create trigger wishes_limit   before insert on public.wishes   for each row execute function public.enforce_limit();
create trigger reports_limit  before insert on public.reports  for each row execute function public.enforce_limit();
create trigger boards_limit   before insert on public.boards   for each row execute function public.enforce_limit();
create trigger memories_limit before insert on public.memories for each row execute function public.enforce_limit();
create trigger letters_limit  before insert on public.letters  for each row execute function public.enforce_limit();

-- Wishes are only public with consent, and a moderator must still approve.
alter table public.wishes add constraint wishes_public_needs_consent check (status <> 'approved' or consent_public);

-- Account deletion. Rows cascade from auth.users. Photos in storage must be removed through the Storage API
-- by the client BEFORE calling this (deleting storage.objects rows in SQL leaves the files behind).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
