-- SECURITY FIX (run once). Self-signups must NEVER get access.
-- New auth users now start DISABLED; only /admin/staff (or the admin SQL below) activates an account.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, full_name, role, is_active)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'staff', false);
  return new;
end $$;

-- Check for unknown accounts created before this fix (staff without an employee file):
-- select email, created_at from public.profiles
--  where role = 'staff' and id not in (select user_id from public.staff_details);
-- Disable any you do not recognize:
-- update public.profiles set is_active = false where email = 'x@y.com';

-- CREATE / PROMOTE YOUR ADMIN (replace the 2 values):
insert into public.profiles (id, email, full_name, role, is_active)
select id, email, 'abas_boukhadra', 'admin', true from auth.users where email = 'abasboukhadra650@gmail.com'
on conflict (id) do update set role = 'admin', full_name = excluded.full_name, is_active = true;
