-- EMPLOYEE FILES PATCH: run once in Supabase SQL Editor

alter table public.profiles add column if not exists is_active boolean not null default true;

-- Private employee file: ADMIN ONLY (staff cannot read it, not even their own)
create table if not exists public.staff_details (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone text,
  cin text,
  birth_date date,
  hire_date date,
  job_title text,
  city text,
  address text,
  emergency_contact text,
  emergency_phone text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.staff_details enable row level security;
drop policy if exists "staff_details admin all" on public.staff_details;
create policy "staff_details admin all" on public.staff_details for all
  using (public.is_admin()) with check (public.is_admin());

-- A disabled employee immediately loses all database access (RPCs and RLS)
create or replace function public.current_role_name() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() and is_active $$;
