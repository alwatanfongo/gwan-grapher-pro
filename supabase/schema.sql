-- GWAN GRAPHER PRO
-- Run once in the Supabase SQL Editor.
-- This file has no passwords and no API keys.
-- The dashboard role that runs this script bypasses Row Level Security,
-- which is how the single owner row is created. The website cannot insert it.

create table if not exists public.admins (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create unique index if not exists admins_only_one on public.admins ((true));

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo', 'video')),
  category text not null check (category in ('wedding', 'birthday', 'films', 'mascot', 'studio', 'social')),
  title text not null check (char_length(title) between 1 and 140),
  description text not null default '',
  storage_path text not null unique check (storage_path ~ '^[a-z]+/[0-9a-f-]{36}\.[a-z0-9]+$'),
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_description_length check (char_length(description) <= 800)
);

create table if not exists public.site_content (
  id text primary key check (id = 'managed'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists media_touch on public.media;
create trigger media_touch before update on public.media
for each row execute function public.touch_updated_at();

drop trigger if exists site_content_touch on public.site_content;
create trigger site_content_touch before update on public.site_content
for each row execute function public.touch_updated_at();

-- True only for a published catalogue file, a path named in the public
-- page content, or the signed-in owner. Paths are restricted so a "%"
-- name cannot match every file.
create or replace function public.path_is_visible(p text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p ~ '^[a-z]+/[0-9a-f-]{36}\.[a-z0-9]+$'
    and (
      exists (select 1 from public.admins a where a.id = auth.uid())
      or exists (
        select 1 from public.media m
        where m.storage_path = p and m.published = true
      )
      or exists (
        select 1 from public.site_content s
        where s.id = 'managed' and position(p in s.data::text) > 0
      )
    );
$$;

revoke all on function public.path_is_visible(text) from public;
grant execute on function public.path_is_visible(text) to anon, authenticated;

alter table public.admins enable row level security;
alter table public.media enable row level security;
alter table public.site_content enable row level security;

drop policy if exists admins_self_read on public.admins;
create policy admins_self_read on public.admins
for select to authenticated
using (id = auth.uid());

drop policy if exists media_public_read on public.media;
create policy media_public_read on public.media
for select to anon, authenticated
using (published = true);

drop policy if exists media_admin_all on public.media;
create policy media_admin_all on public.media
for all to authenticated
using (exists (select 1 from public.admins a where a.id = auth.uid()))
with check (exists (select 1 from public.admins a where a.id = auth.uid()));

drop policy if exists site_public_read on public.site_content;
create policy site_public_read on public.site_content
for select to anon, authenticated
using (true);

drop policy if exists site_admin_write on public.site_content;
create policy site_admin_write on public.site_content
for all to authenticated
using (exists (select 1 from public.admins a where a.id = auth.uid()))
with check (exists (select 1 from public.admins a where a.id = auth.uid()));

grant select on public.admins to authenticated;
grant select on public.media to anon, authenticated;
grant insert, update, delete on public.media to authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gwan-media',
  'gwan-media',
  false,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists gwan_media_select on storage.objects;
create policy gwan_media_select on storage.objects
for select to anon, authenticated
using (bucket_id = 'gwan-media' and public.path_is_visible(name));

drop policy if exists gwan_media_insert on storage.objects;
create policy gwan_media_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'gwan-media'
  and exists (select 1 from public.admins a where a.id = auth.uid())
  and name ~ '^[a-z]+/[0-9a-f-]{36}\.[a-z0-9]+$'
);

drop policy if exists gwan_media_update on storage.objects;
create policy gwan_media_update on storage.objects
for update to authenticated
using (bucket_id = 'gwan-media' and exists (select 1 from public.admins a where a.id = auth.uid()))
with check (bucket_id = 'gwan-media' and exists (select 1 from public.admins a where a.id = auth.uid()));

drop policy if exists gwan_media_delete on storage.objects;
create policy gwan_media_delete on storage.objects
for delete to authenticated
using (bucket_id = 'gwan-media' and exists (select 1 from public.admins a where a.id = auth.uid()));

-- There is intentionally no insert/update/delete policy on public.admins.
-- Create the only owner from the Supabase dashboard, then run:
--
-- insert into public.admins (id, email)
-- select id, email from auth.users
-- where email = 'owner@example.com';
