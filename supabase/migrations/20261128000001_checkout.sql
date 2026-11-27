-- =====================================================================
-- RESH — cart pricing & order creation
--
-- price_cart()   : the single source of truth for what a cart costs
--                  (current prices, stock, discount rules, delivery fee).
-- create_order() : atomically re-prices, locks stock, writes the order,
--                  item snapshots, stock movements and discount usage.
--
-- Both are SECURITY DEFINER and callable ONLY by the service role, i.e.
-- from validated, rate-limited server code — never directly by browsers
-- (prevents discount-code probing and order forgery).
-- =====================================================================

-- Unguessable token for guest order links (/order/<token>).
alter table public.orders add column public_token uuid not null default gen_random_uuid();
create unique index orders_public_token_idx on public.orders (public_token);

-- ---------- Collection membership (curated + derived) ----------
-- Category collections and "best-sellers" are derived; curated collections
-- use product_collections. Mirrors search_products().
create or replace function public.product_in_collection(p_product uuid, p_collection uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.product_collections pc where pc.product_id = p_product and pc.collection_id = p_collection)
      or exists (
        select 1
        from public.collections col
        join public.products p on p.id = p_product
        join public.categories c on c.id = p.category_id
        where col.id = p_collection
          and (col.slug = c.slug or (col.slug = 'best-sellers' and p.is_best_seller))
      );
$$;

-- ---------- Delivery zone for a state ----------
-- A zone naming the state wins over a catch-all zone (empty states list);
-- ties go to the cheaper zone.
create or replace function public.delivery_zone_for_state(p_state text)
returns public.delivery_zones
language sql
stable
security definer
set search_path = ''
as $$
  select z.*
  from public.delivery_zones z
  where z.is_active
    and not z.is_international
    and (p_state = any (z.states) or cardinality(z.states) = 0)
  order by (cardinality(z.states) = 0), z.fee, z.sort_order
  limit 1;
$$;

-- ---------- Cart pricing ----------
/**
 * p_items: [{"variant_id": "<uuid>", "quantity": 2}, ...]
 * Returns jsonb:
 * {
 *   currency, subtotal, total,
 *   lines:  [{variant_id, product_id, slug, name, brand, label, sku, image_url,
 *             unit_price, compare_at_price, quantity, line_total, stock, options:[…]}],
 *   issues: [{variant_id, code: unavailable|invalid_quantity|out_of_stock|insufficient_stock, available}],
 *   discount: {code, amount, description, error},
 *   delivery: {zone_id, zone_name, fee, days_min, days_max, allows_pay_on_delivery, error}
 * }
 */
create or replace function public.price_cart(
  p_items jsonb,
  p_discount_code text default null,
  p_state text default null,
  p_user_id uuid default null,
  p_email text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r record;
  v_lines jsonb := '[]'::jsonb;
  v_issues jsonb := '[]'::jsonb;
  v_subtotal bigint := 0;
  v_code text := upper(nullif(trim(coalesce(p_discount_code, '')), ''));
  d public.discounts%rowtype;
  v_discount bigint := 0;
  v_discount_error text;
  v_eligible bigint := 0;
  v_used int;
  z public.delivery_zones%rowtype;
  v_fee bigint;
  v_delivery_error text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'invalid_items';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'too_many_items';
  end if;

  for r in
    with requested as (
      select (e ->> 'variant_id')::uuid as variant_id, sum((e ->> 'quantity')::int)::int as quantity
      from jsonb_array_elements(p_items) e
      group by 1
    )
    select q.variant_id, q.quantity,
           v.id as vid, v.sku, v.label, v.price, v.compare_at_price, v.stock, v.is_active,
           p.id as product_id, p.slug, p.name, p.status, b.name as brand_name,
           (select pi.url from public.product_images pi where pi.product_id = p.id order by pi.sort_order limit 1) as image_url,
           (select coalesce(jsonb_agg(jsonb_build_object('variant_id', v2.id, 'label', v2.label, 'price', v2.price, 'stock', v2.stock) order by v2.sort_order), '[]'::jsonb)
              from public.product_variants v2 where v2.product_id = p.id and v2.is_active) as options
    from requested q
    left join public.product_variants v on v.id = q.variant_id
    left join public.products p on p.id = v.product_id
    left join public.brands b on b.id = p.brand_id
  loop
    if r.vid is null or not r.is_active or r.status <> 'published' then
      v_issues := v_issues || jsonb_build_object('variant_id', r.variant_id, 'code', 'unavailable', 'available', 0);
      continue;
    end if;
    if r.quantity is null or r.quantity < 1 or r.quantity > 10 then
      v_issues := v_issues || jsonb_build_object('variant_id', r.vid, 'code', 'invalid_quantity', 'available', r.stock);
      continue;
    end if;
    if r.stock < r.quantity then
      v_issues := v_issues || jsonb_build_object(
        'variant_id', r.vid,
        'code', case when r.stock = 0 then 'out_of_stock' else 'insufficient_stock' end,
        'available', r.stock
      );
    end if;
    v_lines := v_lines || jsonb_build_object(
      'variant_id', r.vid, 'product_id', r.product_id, 'slug', r.slug, 'name', r.name, 'brand', r.brand_name,
      'label', r.label, 'sku', r.sku, 'image_url', r.image_url,
      'unit_price', r.price, 'compare_at_price', r.compare_at_price, 'quantity', r.quantity,
      'line_total', r.price * r.quantity, 'stock', r.stock, 'options', r.options
    );
    v_subtotal := v_subtotal + r.price * r.quantity;
  end loop;

  -- ----- Discount -----
  if v_code is not null then
    select * into d from public.discounts where code = v_code;
    if not found or not d.is_active then
      v_discount_error := 'invalid';
    elsif d.starts_at is not null and now() < d.starts_at then
      v_discount_error := 'not_started';
    elsif d.expires_at is not null and now() >= d.expires_at then
      v_discount_error := 'expired';
    elsif d.usage_limit is not null and d.times_used >= d.usage_limit then
      v_discount_error := 'usage_limit';
    elsif v_subtotal < d.min_order_amount then
      v_discount_error := 'min_order';
    else
      if d.usage_limit_per_customer is not null and (p_user_id is not null or p_email is not null) then
        select count(*) into v_used
        from public.discount_usage u
        where u.discount_id = d.id
          and ((p_user_id is not null and u.user_id = p_user_id) or (p_email is not null and lower(u.email) = lower(p_email)));
        if v_used >= d.usage_limit_per_customer then
          v_discount_error := 'customer_limit';
        end if;
      end if;

      if v_discount_error is null then
        select coalesce(sum((l ->> 'line_total')::bigint), 0) into v_eligible
        from jsonb_array_elements(v_lines) l
        where d.scope = 'all'
           or (d.scope = 'products' and exists (
                 select 1 from public.discount_products dp
                 where dp.discount_id = d.id and dp.product_id = (l ->> 'product_id')::uuid))
           or (d.scope = 'collections' and exists (
                 select 1 from public.discount_collections dc
                 where dc.discount_id = d.id and public.product_in_collection((l ->> 'product_id')::uuid, dc.collection_id)));

        if v_eligible = 0 then
          v_discount_error := 'not_applicable';
        elsif d.type = 'percentage' then
          v_discount := floor(v_eligible * d.value / 100.0)::bigint;
        else
          v_discount := least(d.value, v_eligible);
        end if;
      end if;
    end if;
  end if;

  -- ----- Delivery -----
  if p_state is not null then
    z := public.delivery_zone_for_state(p_state);
    if z.id is null then
      v_delivery_error := 'no_zone';
    else
      v_fee := case
        when z.free_delivery_threshold is not null and (v_subtotal - v_discount) >= z.free_delivery_threshold then 0
        else z.fee
      end;
    end if;
  end if;

  return jsonb_build_object(
    'currency', 'NGN',
    'lines', v_lines,
    'issues', v_issues,
    'subtotal', v_subtotal,
    'discount', jsonb_build_object(
      'code', v_code,
      'amount', v_discount,
      'description', case when v_discount > 0 then d.description end,
      'error', v_discount_error
    ),
    'delivery', jsonb_build_object(
      'zone_id', z.id,
      'zone_name', z.name,
      'fee', v_fee,
      'free_delivery_threshold', z.free_delivery_threshold,
      'days_min', z.estimated_days_min,
      'days_max', z.estimated_days_max,
      'allows_pay_on_delivery', coalesce(z.allows_pay_on_delivery, false),
      'error', v_delivery_error
    ),
    'total', v_subtotal - v_discount + coalesce(v_fee, 0)
  );
end;
$$;

-- ---------- Order creation ----------
/**
 * p_order: {
 *   idempotency_key, user_id (set by the server from the session, or null),
 *   email, full_name, phone, address_line1, address_line2, city, state,
 *   delivery_instructions, customer_notes, payment_method, discount_code,
 *   items: [{variant_id, quantity}]
 * }
 * Raises an exception with a machine-readable message on any problem:
 *   cart_issues | empty_cart | discount_invalid:<reason> | no_delivery_zone |
 *   payment_method_unavailable
 * Returns {order_id, order_number, public_token, total, duplicate}.
 */
create or replace function public.create_order(p_order jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_key uuid := (p_order ->> 'idempotency_key')::uuid;
  v_user uuid := nullif(p_order ->> 'user_id', '')::uuid;
  v_method public.payment_method := (p_order ->> 'payment_method')::public.payment_method;
  v_items jsonb := p_order -> 'items';
  v_existing record;
  q jsonb;
  s public.store_settings%rowtype;
  v_order public.orders%rowtype;
  l jsonb;
  v_new_stock int;
begin
  if v_key is null then
    raise exception 'missing_idempotency_key';
  end if;

  -- Same checkout submitted twice → return the first order.
  select id, order_number, public_token, total into v_existing from public.orders where idempotency_key = v_key;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
      'public_token', v_existing.public_token, 'total', v_existing.total, 'duplicate', true);
  end if;

  -- Lock the variants being bought (stable order avoids deadlocks) so two
  -- customers can't both buy the last bottle.
  perform 1 from public.product_variants
  where id in (select (e ->> 'variant_id')::uuid from jsonb_array_elements(v_items) e)
  order by id
  for update;

  q := public.price_cart(v_items, p_order ->> 'discount_code', p_order ->> 'state', v_user, p_order ->> 'email');

  if jsonb_array_length(q -> 'issues') > 0 then
    raise exception 'cart_issues' using detail = (q -> 'issues')::text;
  end if;
  if jsonb_array_length(q -> 'lines') = 0 then
    raise exception 'empty_cart';
  end if;
  if q -> 'discount' ->> 'error' is not null then
    raise exception 'discount_invalid:%', q -> 'discount' ->> 'error';
  end if;
  if q -> 'delivery' ->> 'zone_id' is null then
    raise exception 'no_delivery_zone';
  end if;

  select * into s from public.store_settings where id;
  if not (
    (v_method = 'paystack' and s.paystack_enabled)
    or (v_method = 'flutterwave' and s.flutterwave_enabled)
    or (v_method = 'bank_transfer' and s.bank_transfer_enabled)
    or (v_method = 'pay_on_delivery' and s.pay_on_delivery_enabled and (q -> 'delivery' ->> 'allows_pay_on_delivery')::boolean)
  ) then
    raise exception 'payment_method_unavailable';
  end if;

  insert into public.orders (
    idempotency_key, user_id, email, full_name, phone,
    address_line1, address_line2, city, state, country, delivery_instructions, customer_notes,
    delivery_zone_id, delivery_zone_name,
    status, payment_status, payment_method, currency,
    subtotal, discount_amount, delivery_fee, total,
    discount_id, discount_code
  )
  values (
    v_key, v_user, lower(trim(p_order ->> 'email')), trim(p_order ->> 'full_name'), trim(p_order ->> 'phone'),
    trim(p_order ->> 'address_line1'), nullif(trim(coalesce(p_order ->> 'address_line2', '')), ''),
    trim(p_order ->> 'city'), p_order ->> 'state', 'NG',
    nullif(trim(coalesce(p_order ->> 'delivery_instructions', '')), ''),
    nullif(trim(coalesce(p_order ->> 'customer_notes', '')), ''),
    (q -> 'delivery' ->> 'zone_id')::uuid, q -> 'delivery' ->> 'zone_name',
    'pending',
    case when v_method = 'pay_on_delivery' then 'pay_on_delivery'::public.payment_status else 'pending'::public.payment_status end,
    v_method, 'NGN',
    (q ->> 'subtotal')::bigint, (q -> 'discount' ->> 'amount')::bigint,
    (q -> 'delivery' ->> 'fee')::bigint, (q ->> 'total')::bigint,
    (select id from public.discounts where code = q -> 'discount' ->> 'code' and (q -> 'discount' ->> 'amount')::bigint > 0),
    case when (q -> 'discount' ->> 'amount')::bigint > 0 then q -> 'discount' ->> 'code' end
  )
  on conflict (idempotency_key) do nothing
  returning * into v_order;

  -- Lost a race with an identical concurrent submission.
  if v_order.id is null then
    select id, order_number, public_token, total into v_existing from public.orders where idempotency_key = v_key;
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
      'public_token', v_existing.public_token, 'total', v_existing.total, 'duplicate', true);
  end if;

  for l in select * from jsonb_array_elements(q -> 'lines') loop
    insert into public.order_items (
      order_id, product_id, variant_id, product_name, brand_name, variant_label, sku, image_url,
      unit_price, quantity, line_total
    ) values (
      v_order.id, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'name', l ->> 'brand',
      l ->> 'label', l ->> 'sku', l ->> 'image_url',
      (l ->> 'unit_price')::bigint, (l ->> 'quantity')::int, (l ->> 'line_total')::bigint
    );

    update public.product_variants
    set stock = stock - (l ->> 'quantity')::int
    where id = (l ->> 'variant_id')::uuid
    returning stock into v_new_stock;

    insert into public.inventory_movements (variant_id, change, stock_after, reason, order_id, created_by)
    values ((l ->> 'variant_id')::uuid, -((l ->> 'quantity')::int), v_new_stock, 'sale', v_order.id, v_user);
  end loop;

  if v_order.discount_id is not null then
    insert into public.discount_usage (discount_id, order_id, user_id, email, amount)
    values (v_order.discount_id, v_order.id, v_user, v_order.email, v_order.discount_amount);
    update public.discounts set times_used = times_used + 1 where id = v_order.discount_id;
  end if;

  insert into public.order_status_history (order_id, status, payment_status, note, changed_by)
  values (v_order.id, v_order.status, v_order.payment_status, 'Order placed', v_user);

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
    'public_token', v_order.public_token, 'total', v_order.total, 'duplicate', false);
end;
$$;

-- Server-only.
revoke execute on function public.price_cart(jsonb, text, text, uuid, text) from public, anon, authenticated;
revoke execute on function public.create_order(jsonb) from public, anon, authenticated;
revoke execute on function public.product_in_collection(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.delivery_zone_for_state(text) from public, anon, authenticated;
grant execute on function public.price_cart(jsonb, text, text, uuid, text) to service_role;
grant execute on function public.create_order(jsonb) to service_role;
grant execute on function public.product_in_collection(uuid, uuid) to service_role;
grant execute on function public.delivery_zone_for_state(text) to service_role;
