-- PHASE 5 PATCH: run once in Supabase SQL Editor (after phase1_schema.sql)

-- 1) log_action must not be callable by anonymous visitors
create or replace function public.log_action(p_ref text, p_action text, p_details jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.activity_logs(reference_code, action_type, actor_id, actor_role, details_json)
  values (p_ref, p_action, auth.uid(), public.current_role_name(), p_details);
end $$;
revoke execute on function public.log_action(text,text,jsonb) from public, anon;
grant execute on function public.log_action(text,text,jsonb) to authenticated;

-- 2) Staff may only read online orders + their own in-store sales (not other sales/revenue data)
drop policy if exists "orders staff read" on public.orders;
create policy "orders admin read" on public.orders for select using (public.is_admin());
create policy "orders staff read" on public.orders for select
  using (public.current_role_name() = 'staff' and (channel = 'online' or created_by = auth.uid()));
