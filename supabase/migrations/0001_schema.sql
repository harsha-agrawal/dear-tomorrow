-- Dear Tomorrow: optional cloud schema (Supabase free tier).
-- STATUS: written for review, NOT yet tested against a live Supabase project, and NOT yet wired into the web app.
-- Run the three files in order in the Supabase SQL editor, or with `supabase db push`.
-- Everything is private by default. Public sharing needs an explicit consent flag and moderator approval.

create extension if not exists pgcrypto;

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  atmosphere   text check (atmosphere in ('auto','morning','rain','golden','blue','midnight')),
  meet_on      date,
  created_at   timestamptz not null default now()
);

create table public.boards (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  format     text not null check (format in ('portrait','landscape','square','a3','calendar')),
  json       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memories (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users (id) on delete cascade,
  photo_path text,                       -- path inside the private 'user-photos' bucket: <owner uuid>/<file>
  filter     text not null default 'none' check (filter in ('none','warm','fade','mono','dusk')),
  caption    text check (char_length(caption) <= 120),
  day        date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.postcards (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users (id) on delete cascade,
  payload    jsonb not null,
  created_at timestamptz not null default now()
);

-- Letters are sealed by the SERVER. See 0002_rls.sql: the body column cannot be selected by clients.
create table public.letters (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 80),
  body       text not null check (char_length(body) between 1 and 6000),
  stationery text not null default 'cream' check (stationery in ('cream','blue','rose','sage')),
  signature  text check (char_length(signature) <= 40),
  sealed_on  date not null default current_date,
  open_on    date not null,
  opened_at  timestamptz,
  created_at timestamptz not null default now(),
  constraint letters_open_after_seal check (open_on > sealed_on)
);

-- Public wishes. Private unless consent_public is true AND a moderator approved it.
create table public.wishes (
  id             uuid primary key default gen_random_uuid(),
  owner          uuid not null references auth.users (id) on delete cascade,
  body           text not null check (char_length(body) between 1 and 140),
  consent_public boolean not null default false,
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at     timestamptz not null default now()
);

-- Four fixed reactions, deliberately without public counts.
create table public.reactions (
  wish_id uuid not null references public.wishes (id) on delete cascade,
  owner   uuid not null references auth.users (id) on delete cascade,
  kind    text not null check (kind in ('hope','same','light','hug')),
  primary key (wish_id, owner, kind)
);

create table public.reports (
  id         uuid primary key default gen_random_uuid(),
  wish_id    uuid not null references public.wishes (id) on delete cascade,
  reporter   uuid not null references auth.users (id) on delete cascade,
  reason     text check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (wish_id, reporter)
);

create table public.moderators (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create index boards_owner_idx    on public.boards (owner);
create index memories_owner_idx  on public.memories (owner);
create index postcards_owner_idx on public.postcards (owner);
create index letters_owner_idx   on public.letters (owner, open_on);
create index wishes_status_idx   on public.wishes (status, created_at desc);
create index wishes_owner_idx    on public.wishes (owner, created_at desc);
