-- GWAN GRAPHER PRO
-- Applied automatically when the Node server connects.
-- Safe to run again. Contains no passwords.
-- Requires PostgreSQL 13 or newer.

create table if not exists admins (
  id integer primary key default 1 check (id = 1),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  csrf_token text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists login_attempts (
  ip text primary key,
  failures integer not null default 0,
  locked_until timestamptz
);

create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo', 'video')),
  category text not null check (category in ('wedding', 'birthday', 'films', 'mascot', 'studio', 'social')),
  title text not null check (char_length(title) between 1 and 140),
  description text not null default '',
  storage_path text not null unique check (storage_path ~ '^[a-z]+/[0-9a-f-]{36}\.[a-z0-9]+$'),
  published boolean not null default false,
  sort_order integer not null default 0,
  subcategory text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_description_length check (char_length(description) <= 800),
  constraint media_subcategory_check check (subcategory is null or subcategory in ('moments', 'portrait', 'ceremony'))
);

create table if not exists site_content (
  id text primary key check (id = 'managed'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
