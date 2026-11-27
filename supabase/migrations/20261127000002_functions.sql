-- =====================================================================
-- RESH — functions & triggers
-- =====================================================================

-- ---------- New user → profile, cart, wishlist ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 120), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'phone'), 30), '')
  );
  insert into public.carts (user_id) values (new.id);
  insert into public.wishlists (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Reviews ----------
/**
 * Before a review is written:
 *  - customers can't approve their own review or fake "verified" status;
 *  - verified_purchase is set from the customer's real paid/delivered orders.
 */
create or replace function public.prepare_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  eligible_order uuid;
begin
  if tg_op = 'INSERT' or new.rating is distinct from old.rating or new.body is distinct from old.body or new.title is distinct from old.title then
    if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
      new.status := 'pending';
    end if;
  end if;

  if new.user_id is not null then
    select o.id into eligible_order
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.user_id = new.user_id
      and oi.product_id = new.product_id
      and (o.payment_status = 'paid' or o.status = 'delivered')
      and o.status <> 'cancelled'
    order by o.placed_at desc
    limit 1;
    new.verified_purchase := eligible_order is not null;
    new.order_id := eligible_order;
  end if;
  return new;
end;
$$;

create trigger prepare_review
before insert or update on public.reviews
for each row execute function public.prepare_review();

/** Keep products.rating_average / rating_count in sync with APPROVED reviews. */
create or replace function public.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p
  set rating_count = s.n,
      rating_average = coalesce(round(s.avg, 1), 0)
  from (
    select count(*)::int as n, avg(rating)::numeric as avg
    from public.reviews
    where product_id = pid and status = 'approved'
  ) s
  where p.id = pid;
  return null;
end;
$$;

create trigger refresh_product_rating
after insert or update or delete on public.reviews
for each row execute function public.refresh_product_rating();

-- ---------- Catalogue search ----------
/**
 * Filtered, sorted, paginated product search for the shop.
 * SECURITY INVOKER: runs with the caller's rights, so RLS still hides
 * unpublished products from the public.
 *
 * Price filters are in minor units and match if ANY active variant is in range.
 * Returns product ids in order plus the total match count.
 */
create or replace function public.search_products(
  p_query text default null,
  p_genders public.product_gender[] default null,
  p_categories text[] default null,
  p_brands text[] default null,
  p_min_price bigint default null,
  p_max_price bigint default null,
  p_in_stock boolean default false,
  p_collection text default null,
  p_sort text default 'newest',
  p_limit int default 12,
  p_offset int default 0
)
returns table (id uuid, total_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with stats as (
    select v.product_id,
           min(v.price) as min_price,
           bool_or(v.stock > 0) as any_stock
    from public.product_variants v
    where v.is_active
    group by v.product_id
  ),
  words as (
    select w from unnest(regexp_split_to_array(lower(trim(coalesce(p_query, ''))), '\s+')) as w
    where w <> ''
  ),
  matched as (
    select p.id, p.created_at, p.sales_count, s.min_price
    from public.products p
    join public.brands b on b.id = p.brand_id
    join public.categories c on c.id = p.category_id
    join stats s on s.product_id = p.id
    where p.status = 'published'
      -- every search word must appear in the name or brand
      and not exists (
        select 1 from words
        where position(words.w in lower(p.name || ' ' || b.name)) = 0
      )
      and (p_genders is null or cardinality(p_genders) = 0 or p.gender = any (p_genders))
      and (p_categories is null or cardinality(p_categories) = 0 or c.slug = any (p_categories))
      and (p_brands is null or cardinality(p_brands) = 0 or b.slug = any (p_brands))
      and (not coalesce(p_in_stock, false) or s.any_stock)
      and (
        (p_min_price is null and p_max_price is null)
        or exists (
          select 1 from public.product_variants v
          where v.product_id = p.id and v.is_active
            and (p_min_price is null or v.price >= p_min_price)
            and (p_max_price is null or v.price <= p_max_price)
        )
      )
      and (
        p_collection is null
        or (p_collection = 'best-sellers' and p.is_best_seller)
        or c.slug = p_collection
        or exists (
          select 1 from public.product_collections pc
          join public.collections col on col.id = pc.collection_id
          where pc.product_id = p.id and col.slug = p_collection
        )
      )
  )
  select m.id, count(*) over () as total_count
  from matched m
  order by
    case when p_sort = 'price-asc' then m.min_price end asc,
    case when p_sort = 'price-desc' then m.min_price end desc,
    case when p_sort = 'popular' then m.sales_count end desc,
    m.created_at desc,
    m.id
  limit greatest(1, least(p_limit, 48))
  offset greatest(0, p_offset);
$$;

-- ---------- Rate limiting ----------
/**
 * Fixed-window counter. Returns TRUE if the action is allowed.
 * Called by trusted server code only (service role); not exposed to clients.
 */
create or replace function public.rate_limit_hit(p_key text, p_window_seconds int, p_max int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  win timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  hits int;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, win, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning count into hits;

  -- Opportunistic clean-up of old windows (cheap, bounded).
  delete from public.rate_limits where window_start < now() - interval '1 day';

  return hits <= p_max;
end;
$$;

revoke execute on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

-- Internal trigger functions must not be callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prepare_review() from public, anon, authenticated;
revoke execute on function public.refresh_product_rating() from public, anon, authenticated;
