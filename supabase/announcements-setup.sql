-- ChronosphearSMP announcements database
-- Run this entire script in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 140),
  body text not null check (char_length(body) between 1 and 10000),
  category text not null check (category in ('Server Updates', 'Events', 'Maintenance')),
  author text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.announcements enable row level security;

drop policy if exists "Admins can read their own admin record" on public.admin_users;
create policy "Admins can read their own admin record"
on public.admin_users for select to authenticated
using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "Anyone can read published announcements" on public.announcements;
create policy "Anyone can read published announcements"
on public.announcements for select to anon, authenticated
using (published = true);

drop policy if exists "Admins can read all announcements" on public.announcements;
create policy "Admins can read all announcements"
on public.announcements for select to authenticated
using (exists (select 1 from public.admin_users au where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))));

drop policy if exists "Admins can insert announcements" on public.announcements;
create policy "Admins can insert announcements"
on public.announcements for insert to authenticated
with check (exists (select 1 from public.admin_users au where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))));

drop policy if exists "Admins can update announcements" on public.announcements;
create policy "Admins can update announcements"
on public.announcements for update to authenticated
using (exists (select 1 from public.admin_users au where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
with check (exists (select 1 from public.admin_users au where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))));

drop policy if exists "Admins can delete announcements" on public.announcements;
create policy "Admins can delete announcements"
on public.announcements for delete to authenticated
using (exists (select 1 from public.admin_users au where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))));

grant usage on schema public to anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
grant select on public.admin_users to authenticated;

-- Once you have created your staff login in Supabase Authentication,
-- add its email using SQL Editor:
-- insert into public.admin_users (email) values ('YOUR-ADMIN-EMAIL');
