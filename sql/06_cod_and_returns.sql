-- COD + RETURNS PATCH: run once in Supabase SQL Editor (after phase1 and phase5_patch)

-- 1) New payment method / statuses
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('card','cash','cod'));
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('pending','paid','paid_cash','cod_pending','paid_cod','cancelled','refunded'));
alter table public.store_settings add column if not exists cod_enabled boolean default true;

-- 2) Create a Cash-on-Delivery order (server only, via /api/checkout-cod)
create or replace function public.create_cod_order(
  p_items jsonb, p_customer_name text, p_phone text, p_city text, p_address text,
  p_lat double precision, p_lng double precision, p_promo text)
returns public.orders language plpgsql security definer set search_path = public as $$
declare priced jsonb; sub numeric; disc numeric := 0; ship numeric; tot numeric; ref text;
        st record; pv record; o public.orders;
begin
  if auth.role() <> 'service_role' then raise exception 'Server only'; end if;
  select * into st from public.store_settings where id = 1;
  if st.cod_enabled is not true then raise exception 'Cash on delivery is not available'; end if;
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
  values (ref,'online','cod',p_customer_name,p_phone,p_city,p_address,p_lat,p_lng,priced,sub,disc,
    nullif(p_promo,''),ship,tot,'cod_pending','COD-' || gen_random_uuid()::text,'paid_pending_fulfillment')
  returning * into o;
  insert into public.activity_logs(reference_code, action_type, actor_role, details_json)
  values (ref,'cod_order','system',jsonb_build_object('total',tot));
  return o;
end $$;
revoke execute on function public.create_cod_order from public, anon, authenticated;
grant execute on function public.create_cod_order to service_role;

-- 3) Fulfillment: COD becomes "paid_cod" when marked delivered (cash collected)
create or replace function public.advance_fulfillment(p_ref text, p_status text)
returns public.orders language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  if not public.is_staff_or_admin() then raise exception 'Not authorized'; end if;
  if p_status not in ('packed','shipped','delivered') then raise exception 'Invalid status'; end if;
  update public.orders
     set fulfillment_status = p_status,
         payment_status = case when p_status = 'delivered' and payment_method = 'cod' and payment_status = 'cod_pending'
                               then 'paid_cod' else payment_status end
   where reference_code = p_ref and channel = 'online' and payment_status in ('paid','cod_pending','paid_cod')
   returning * into o;
  if not found then raise exception 'Order not found or not payable'; end if;
  perform public.log_action(p_ref,'fulfillment_'||p_status,'{}'::jsonb);
  return o;
end $$;

-- 4) Financials: only collected money counts (COD counts once delivered)
create or replace function public.financial_summary(p_from timestamptz default now() - interval '30 days', p_to timestamptz default now())
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  return (select jsonb_build_object(
    'orders', count(*),
    'revenue', coalesce(sum(total_amount),0),
    'card_total', coalesce(sum(total_amount) filter (where payment_method='card'),0),
    'cash_total', coalesce(sum(total_amount) filter (where payment_method='cash'),0),
    'cod_total',  coalesce(sum(total_amount) filter (where payment_method='cod'),0),
    'discounts', coalesce(sum(discount_amount),0))
   from public.orders
   where payment_status in ('paid','paid_cash','paid_cod') and created_at between p_from and p_to);
end $$;

-- 5) Default Return & Exchange policy (only if still empty). EDIT the numbers to match your real rules.
update public.store_settings set return_policy = $policy$
RETURN & EXCHANGE POLICY

1. Return period: you may return or exchange an item within 7 days of receiving it (or of purchase in store).
2. Condition: the item must be unworn, unwashed, with its original tags and packaging, and accompanied by your receipt or order reference.
3. Exchanges: size or model exchanges are subject to stock availability.
4. Defective or wrong item: contact us within 48 hours of delivery with photos. We will replace it or refund you, and cover the return shipping.
5. Refunds: card payments are refunded to the original card (5-10 business days depending on your bank). Cash and cash-on-delivery purchases are refunded in cash at the store or by bank transfer.
6. Shipping fees are not refundable unless the item is defective or wrong.
7. Cash on delivery: please check your parcel at delivery. Repeated refusal of orders may lead to cash on delivery being disabled for your account.
8. How to return: contact us (WhatsApp, phone or email) with your order reference, then bring or send the item back as agreed.

سياسة الإرجاع والاستبدال

1. مدة الإرجاع: يمكنك إرجاع المنتج أو استبداله خلال 7 أيام من استلامه (أو من شرائه من المحل).
2. الحالة: يجب أن يكون المنتج غير ملبوس وغير مغسول، بعلاماته وغلافه الأصلي، مع الوصل أو رقم الطلب.
3. الاستبدال: استبدال المقاس أو الموديل رهين بتوفر المخزون.
4. منتج معيب أو خاطئ: تواصل معنا خلال 48 ساعة من التسليم مع صور. سنستبدله أو نرجع لك المبلغ، وتكاليف الإرجاع علينا.
5. الاسترجاع: الأداء بالبطاقة يرجع لنفس البطاقة (5 إلى 10 أيام عمل حسب البنك). الأداء نقداً أو عند الاستلام يرجع نقداً في المحل أو بتحويل بنكي.
6. مصاريف الشحن غير قابلة للاسترجاع إلا في حالة منتج معيب أو خاطئ.
7. الدفع عند الاستلام: المرجو فحص الطرد عند التسليم. تكرار رفض الطلبات قد يؤدي إلى إيقاف الدفع عند الاستلام لحسابك.
8. طريقة الإرجاع: تواصل معنا (واتساب، هاتف أو بريد) مع رقم الطلب، ثم أحضر المنتج أو أرسله حسب الاتفاق.
$policy$
where id = 1 and (return_policy is null or btrim(return_policy) = '');
