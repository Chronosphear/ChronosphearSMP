-- ChronosphearSMP announcement storage
-- Run this in Supabase SQL Editor.
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  category text not null check (category in ('Server Updates','Events','Maintenance')),
  body text not null check (char_length(body) between 1 and 8000),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  token_hash text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;
alter table public.admin_sessions enable row level security;

-- Public visitors can read published posts only.
drop policy if exists "Public can read published announcements" on public.announcements;
create policy "Public can read published announcements"
on public.announcements for select
to anon, authenticated
using (published = true);

-- No direct public writes. Admin writes happen only inside the Edge Function
-- using the server-side service-role key.
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;
revoke all on public.admin_sessions from anon, authenticated;

create index if not exists announcements_public_feed_idx
on public.announcements (published, created_at desc);
create index if not exists admin_sessions_expiry_idx
on public.admin_sessions (expires_at);
