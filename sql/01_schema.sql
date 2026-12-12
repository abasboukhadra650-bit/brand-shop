-- =====================================================================
-- PHASE 1: Schema + RLS + atomic functions (Supabase / PostgreSQL)
-- Run in Supabase SQL Editor, in one go.
-- sizes_json format: [{"size":"S","stock":3,"barcode":"123"},{"size":"M","stock":0,"barcode":"124"}]
-- items_json format: [{"product_id":"uuid","title":"..","size":"M","barcode":"..","quantity":2,"unit_price":100}]
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- TABLES ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'staff' check (role in ('admin','staff')),
  created_at timestamptz default now()
);

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  brand_name text default 'My Brand',
  brand_tagline text,
  logo_url text,
  primary_color text default '#111111',
  secondary_color text default '#f5f5f5',
  currency text default 'MAD',
  phone_number text,
  contact_email text,
  whatsapp_number text,
  show_whatsapp boolean default true,
  facebook_url text,
  show_facebook boolean default true,
  instagram_url text,
  show_instagram boolean default true,
  shipping_fee numeric(10,2) default 0,
  free_shipping_threshold numeric(10,2),
  low_stock_threshold int default 2,
  meta_pixel_id text,
  store_address text,
  google_maps_url text,
  latitude double precision,
  longitude double precision,
  opening_hours text,
  return_policy text,
  privacy_policy text,
  terms_conditions text,
  updated_at timestamptz default now()
);
insert into public.store_settings (id) values (1) on conflict do nothing;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  sku text unique,
  sizes_json jsonb not null default '[]',
  size_guide_json jsonb default '[]',
  image_url text,
  is_active boolean default true,
  created_at timestamptz default now()
);
create index products_barcodes_idx on public.products using gin (sizes_json);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  expires_at timestamptz,
  usage_count int default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

create sequence public.order_ref_seq start 1000;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  channel text not null check (channel in ('online','in_store')),
  payment_method text not null check (payment_method in ('card','cash')),
  customer_name text,
  customer_phone text,
  city text,
  address text,
  customer_latitude double precision,
  customer_longitude double precision,
  items_json jsonb not null,
  subtotal_amount numeric(10,2) not null,
  discount_amount numeric(10,2) default 0,
  promo_code text,
  shipping_amount numeric(10,2) default 0,
  total_amount numeric(10,2) not null,
  payment_status text not null default 'pending'
    check (payment_status in ('pending','paid','paid_cash','cancelled','refunded')),
  payment_reference text,
  fulfillment_status text not null default 'paid_pending_fulfillment'
    check (fulfillment_status in ('paid_pending_fulfillment','packed','shipped','delivered','completed','cancelled')),
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);
create index orders_created_idx on public.orders (created_at desc);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  reference_code text,
  action_type text not null,
  actor_id uuid,
  actor_role text,
  details_json jsonb,
  created_at timestamptz default now()
);

-- ---------- HELPERS ----------
create or replace function public.current_role_name() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.current_role_name() = 'admin', false) $$;

create or replace function public.is_staff_or_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.current_role_name() in ('admin','staff'), false) $$;

create or replace function public.log_action(p_ref text, p_action text, p_details jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_logs(reference_code, action_type, actor_id, actor_role, details_json)
  values (p_ref, p_action, auth.uid(), public.current_role_name(), p_details);
end $$;

-- Auto-create profile on signup (default staff; admin promoted manually)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'staff');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.promo_codes enable row level security;
alter table public.orders enable row level security;
alter table public.activity_logs enable row level security;

-- profiles
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "admin manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- store_settings: public read, admin write
create policy "settings public read" on public.store_settings for select using (true);
create policy "settings admin write" on public.store_settings for update using (public.is_admin()) with check (public.is_admin());

-- products: public sees active; staff read all; admin writes (staff stock changes go through RPC only)
create policy "products public read" on public.products for select using (is_active = true or public.is_staff_or_admin());
create policy "products admin write" on public.products for all using (public.is_admin()) with check (public.is_admin());

-- promo codes: admin only (validation via RPC)
create policy "promo admin all" on public.promo_codes for all using (public.is_admin()) with check (public.is_admin());

-- orders: staff/admin read; no direct writes (RPC only); staff cannot see via aggregates in UI, admin dashboards use is_admin RPC
create policy "orders staff read" on public.orders for select using (public.is_staff_or_admin());
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());

-- logs: admin read only
create policy "logs admin read" on public.activity_logs for select using (public.is_admin());

-- ---------- STOCK HELPERS ----------
-- Deduct stock for a list of items atomically. Raises if insufficient.
create or replace function public._deduct_stock(p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare it jsonb; prod record; new_sizes jsonb;
begin
  for it in select * from jsonb_array_elements(p_items) loop
    select * into prod from public.products where id = (it->>'product_id')::uuid for update;
    if not found then raise exception 'Product not found: %', it->>'product_id'; end if;
    select jsonb_agg(
      case when s->>'size' = it->>'size' then
        case when (s->>'stock')::int >= (it->>'quantity')::int then
          jsonb_set(s, '{stock}', to_jsonb((s->>'stock')::int - (it->>'quantity')::int))
        else s end
      else s end)
    into new_sizes from jsonb_array_elements(prod.sizes_json) s;
    -- verify deduction really happened
    if not exists (
      select 1 from jsonb_array_elements(prod.sizes_json) s
      where s->>'size' = it->>'size' and (s->>'stock')::int >= (it->>'quantity')::int
    ) then
      raise exception 'Insufficient stock for % (size %)', prod.title, it->>'size';
    end if;
    update public.products set sizes_json = new_sizes where id = prod.id;
  end loop;
end $$;

create or replace function public._restore_stock(p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare it jsonb; prod record; new_sizes jsonb;
begin
  for it in select * from jsonb_array_elements(p_items) loop
    select * into prod from public.products where id = (it->>'product_id')::uuid for update;
    if found then
      select jsonb_agg(
        case when s->>'size' = it->>'size'
          then jsonb_set(s, '{stock}', to_jsonb((s->>'stock')::int + (it->>'quantity')::int))
          else s end)
      into new_sizes from jsonb_array_elements(prod.sizes_json) s;
      update public.products set sizes_json = new_sizes where id = prod.id;
    end if;
  end loop;
end $$;

-- Merge duplicate product+size lines into one line (quantity grouping rule)
create or replace function public._group_items(p_items jsonb) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'product_id', product_id, 'size', size,
    'quantity', qty)), '[]'::jsonb)
  from (
    select i->>'product_id' as product_id, i->>'size' as size, sum((i->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) i group by 1,2
  ) g
$$;

-- Build priced line items from DB prices (never trust client prices)
create or replace function public._price_items(p_items jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g jsonb := public._group_items(p_items); it jsonb; prod record; barcode text; out jsonb := '[]'::jsonb;
begin
  for it in select * from jsonb_array_elements(g) loop
    select * into prod from public.products where id = (it->>'product_id')::uuid and is_active = true;
    if not found then raise exception 'Product unavailable: %', it->>'product_id'; end if;
    select s->>'barcode' into barcode from jsonb_array_elements(prod.sizes_json) s where s->>'size' = it->>'size';
    out := out || jsonb_build_object(
      'product_id', prod.id, 'title', prod.title, 'size', it->>'size', 'barcode', barcode,
      'sku', prod.sku, 'quantity', (it->>'quantity')::int, 'unit_price', prod.price,
      'line_total', prod.price * (it->>'quantity')::int);
  end loop;
  return out;
end $$;

-- ---------- PROMO VALIDATION ----------
create or replace function public.validate_promo(p_code text, p_subtotal numeric)
returns table(valid boolean, discount numeric, message text)
language plpgsql security definer set search_path = public as $$
declare pc record; d numeric;
begin
  select * into pc from public.promo_codes where upper(code) = upper(p_code);
  if not found or not pc.is_active or (pc.expires_at is not null and pc.expires_at < now()) then
    return query select false, 0::numeric, 'Invalid or expired code'; return;
  end if;
  d := case when pc.discount_type = 'percentage' then round(p_subtotal * pc.discount_value / 100, 2)
            else least(pc.discount_value, p_subtotal) end;
  return query select true, d, 'OK';
end $$;

-- ---------- IN-STORE SALE (staff/admin, cash) ----------
create or replace function public.create_instore_sale(p_items jsonb)
returns public.orders language plpgsql security definer set search_path = public as $$
declare priced jsonb; sub numeric; ref text; o public.orders;
begin
  if not public.is_staff_or_admin() then raise exception 'Not authorized'; end if;
  priced := public._price_items(p_items);
  if jsonb_array_length(priced) = 0 then raise exception 'Empty sale'; end if;
  select sum((i->>'line_total')::numeric) into sub from jsonb_array_elements(priced) i;
  perform public._deduct_stock(public._group_items(p_items));
  ref := 'S-' || to_char(now(),'YYMMDD') || '-' || nextval('public.order_ref_seq');
  insert into public.orders(reference_code, channel, payment_method, items_json, subtotal_amount,
    total_amount, payment_status, fulfillment_status, created_by)
  values (ref,'in_store','cash',priced,sub,sub,'paid_cash','completed',auth.uid())
  returning * into o;
  perform public.log_action(ref,'instore_sale',jsonb_build_object('total',sub,'items',priced));
  return o;
end $$;

-- ---------- ONLINE ORDER (called by server after Stripe confirms payment, service_role) ----------
create or replace function public.create_online_order(
  p_items jsonb, p_customer_name text, p_phone text, p_city text, p_address text,
  p_lat double precision, p_lng double precision, p_promo text, p_payment_reference text)
returns public.orders language plpgsql security definer set search_path = public as $$
declare priced jsonb; sub numeric; disc numeric := 0; ship numeric; tot numeric; ref text;
        st record; pv record; o public.orders;
begin
  if auth.role() <> 'service_role' then raise exception 'Server only'; end if;
  if exists (select 1 from public.orders where payment_reference = p_payment_reference) then
    select * into o from public.orders where payment_reference = p_payment_reference; return o; -- idempotent
  end if;
  select * into st from public.store_settings where id = 1;
  priced := public._price_items(p_items);
  select sum((i->>'line_total')::numeric) into sub from jsonb_array_elements(priced) i;
  if p_promo is not null and p_promo <> '' then
    select * into pv from public.validate_promo(p_promo, sub);
    if pv.valid then
      disc := pv.discount;
      update public.promo_codes set usage_count = usage_count + 1 where upper(code) = upper(p_promo);
    end if;
  end if;
  ship := case when st.free_shipping_threshold is not null and (sub - disc) >= st.free_shipping_threshold
               then 0 else coalesce(st.shipping_fee,0) end;
  tot := sub - disc + ship;
  perform public._deduct_stock(public._group_items(p_items));
  ref := 'W-' || to_char(now(),'YYMMDD') || '-' || nextval('public.order_ref_seq');
  insert into public.orders(reference_code, channel, payment_method, customer_name, customer_phone, city, address,
    customer_latitude, customer_longitude, items_json, subtotal_amount, discount_amount, promo_code,
    shipping_amount, total_amount, payment_status, payment_reference, fulfillment_status)
  values (ref,'online','card',p_customer_name,p_phone,p_city,p_address,p_lat,p_lng,priced,sub,disc,
    nullif(p_promo,''),ship,tot,'paid',p_payment_reference,'paid_pending_fulfillment')
  returning * into o;
  insert into public.activity_logs(reference_code, action_type, actor_role, details_json)
  values (ref,'online_order','system',jsonb_build_object('total',tot,'payment_reference',p_payment_reference));
  return o;
end $$;

-- Server-side quote (used before creating the Stripe payment)
create or replace function public.quote_cart(p_items jsonb, p_promo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare priced jsonb; sub numeric; disc numeric := 0; ship numeric; st record; pv record;
begin
  select * into st from public.store_settings where id = 1;
  priced := public._price_items(p_items);
  select sum((i->>'line_total')::numeric) into sub from jsonb_array_elements(priced) i;
  if p_promo is not null and p_promo <> '' then
    select * into pv from public.validate_promo(p_promo, sub);
    if pv.valid then disc := pv.discount; end if;
  end if;
  ship := case when st.free_shipping_threshold is not null and (sub - disc) >= st.free_shipping_threshold
               then 0 else coalesce(st.shipping_fee,0) end;
  return jsonb_build_object('items',priced,'subtotal',sub,'discount',disc,'shipping',ship,'total',sub-disc+ship);
end $$;

-- ---------- FULFILLMENT (staff/admin) ----------
create or replace function public.advance_fulfillment(p_ref text, p_status text)
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  if not public.is_staff_or_admin() then raise exception 'Not authorized'; end if;
  if p_status not in ('packed','shipped','delivered') then raise exception 'Invalid status'; end if;
  update public.orders set fulfillment_status = p_status
   where reference_code = p_ref and channel = 'online' and payment_status = 'paid'
   returning * into o;
  if not found then raise exception 'Order not found or not payable'; end if;
  perform public.log_action(p_ref,'fulfillment_'||p_status,'{}'::jsonb);
  return o;
end $$;

-- ---------- CANCEL / REFUND + STOCK RESTORE (admin only) ----------
create or replace function public.cancel_order(p_ref text, p_reason text, p_refund boolean default false)
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  select * into o from public.orders where reference_code = p_ref for update;
  if not found then raise exception 'Order not found'; end if;
  if o.payment_status in ('cancelled','refunded') then raise exception 'Already cancelled'; end if;
  perform public._restore_stock(public._group_items(o.items_json));
  update public.orders
    set payment_status = case when p_refund then 'refunded' else 'cancelled' end,
        fulfillment_status = 'cancelled'
    where id = o.id returning * into o;
  perform public.log_action(p_ref, case when p_refund then 'refund' else 'cancel' end,
                            jsonb_build_object('reason',p_reason));
  return o;
end $$;

-- ---------- BARCODE LOOKUP (staff/admin) ----------
create or replace function public.find_by_barcode(p_code text)
returns table(product_id uuid, title text, price numeric, size text, stock int, image_url text)
language sql stable security definer set search_path = public as $$
  select p.id, p.title, p.price, s->>'size', (s->>'stock')::int, p.image_url
  from public.products p, jsonb_array_elements(p.sizes_json) s
  where public.is_staff_or_admin() and p.is_active and (s->>'barcode' = p_code or p.sku = p_code)
$$;

-- ---------- FINANCIALS (admin only) ----------
create or replace function public.financial_summary(p_from timestamptz default now() - interval '30 days', p_to timestamptz default now())
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  return (select jsonb_build_object(
    'orders', count(*),
    'revenue', coalesce(sum(total_amount),0),
    'card_total', coalesce(sum(total_amount) filter (where payment_method='card'),0),
    'cash_total', coalesce(sum(total_amount) filter (where payment_method='cash'),0),
    'discounts', coalesce(sum(discount_amount),0))
   from public.orders
   where payment_status in ('paid','paid_cash') and created_at between p_from and p_to);
end $$;

create or replace function public.low_stock_alerts()
returns table(product_id uuid, title text, size text, stock int)
language sql stable security definer set search_path = public as $$
  select p.id, p.title, s->>'size', (s->>'stock')::int
  from public.products p, jsonb_array_elements(p.sizes_json) s, public.store_settings st
  where public.is_admin() and p.is_active and (s->>'stock')::int <= st.low_stock_threshold
$$;

-- ---------- GRANTS ----------
revoke execute on function public.create_online_order from public, anon, authenticated;
grant execute on function public.create_online_order to service_role;
grant execute on function public.validate_promo, public.quote_cart to anon, authenticated;
grant execute on function public.create_instore_sale, public.advance_fulfillment,
  public.find_by_barcode to authenticated;
grant execute on function public.cancel_order, public.financial_summary,
  public.low_stock_alerts to authenticated;
revoke execute on function public._deduct_stock, public._restore_stock, public._price_items
  from public, anon, authenticated;

-- ---------- STORAGE ----------
insert into storage.buckets (id, name, public) values ('brand-assets','brand-assets',true)
on conflict do nothing;
create policy "assets public read" on storage.objects for select using (bucket_id = 'brand-assets');
create policy "assets admin write" on storage.objects for all
  using (bucket_id = 'brand-assets' and public.is_admin())
  with check (bucket_id = 'brand-assets' and public.is_admin());

-- After first signup, promote yourself:
-- update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';
