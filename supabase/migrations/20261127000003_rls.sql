-- =====================================================================
-- RESH — Row Level Security
--
-- Rules of thumb
--   * Public (anon) can read: published products and their variants/images,
--     active brands/categories/collections/zones, approved reviews, settings.
--   * Customers can read/write only their own rows (auth.uid()).
--   * Admins (profiles.role = 'admin', checked by is_admin()) manage everything.
--   * Orders, payments and stock are WRITTEN only by trusted server code
--     (service role, which bypasses RLS) after validation.
--   * `(select auth.uid())` is wrapped in a sub-select so Postgres evaluates
--     it once per query, not once per row.
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'addresses', 'brands', 'categories', 'collections', 'products', 'product_images',
    'product_collections', 'product_variants', 'inventory_movements', 'carts', 'cart_items',
    'wishlists', 'wishlist_items', 'delivery_zones', 'discounts', 'discount_products',
    'discount_collections', 'orders', 'order_items', 'order_status_history', 'payments',
    'payment_events', 'bank_transfer_submissions', 'discount_usage', 'reviews', 'store_settings',
    'exchange_rates', 'newsletter_subscribers', 'rate_limits'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- ---------- Profiles ----------
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles: admin update" on public.profiles
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Customers may only change these columns — never their role.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
revoke insert, delete on public.profiles from anon, authenticated;

-- ---------- Addresses ----------
create policy "addresses: own" on public.addresses
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "addresses: admin read" on public.addresses
  for select to authenticated
  using ((select public.is_admin()));

-- ---------- Catalogue (public read, admin write) ----------
create policy "brands: public read active" on public.brands
  for select using (is_active or (select public.is_admin()));
create policy "brands: admin write" on public.brands
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "categories: public read active" on public.categories
  for select using (is_active or (select public.is_admin()));
create policy "categories: admin write" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "collections: public read active" on public.collections
  for select using (is_active or (select public.is_admin()));
create policy "collections: admin write" on public.collections
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "products: public read published" on public.products
  for select using (status = 'published' or (select public.is_admin()));
create policy "products: admin write" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_images: public read" on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and p.status = 'published')
    or (select public.is_admin())
  );
create policy "product_images: admin write" on public.product_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_collections: public read" on public.product_collections
  for select using (
    exists (select 1 from public.products p where p.id = product_id and p.status = 'published')
    or (select public.is_admin())
  );
create policy "product_collections: admin write" on public.product_collections
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_variants: public read" on public.product_variants
  for select using (
    (is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'published'))
    or (select public.is_admin())
  );
create policy "product_variants: admin write" on public.product_variants
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "inventory_movements: admin read" on public.inventory_movements
  for select to authenticated using ((select public.is_admin()));

-- ---------- Carts & wishlists (owner only) ----------
create policy "carts: own" on public.carts
  for select to authenticated using (user_id = (select auth.uid()));

create policy "cart_items: own" on public.cart_items
  for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

create policy "wishlists: own" on public.wishlists
  for select to authenticated using (user_id = (select auth.uid()));

create policy "wishlist_items: own" on public.wishlist_items
  for all to authenticated
  using (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())))
  with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = (select auth.uid())));

-- ---------- Delivery, discounts ----------
create policy "delivery_zones: public read active" on public.delivery_zones
  for select using (is_active or (select public.is_admin()));
create policy "delivery_zones: admin write" on public.delivery_zones
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Discount codes are validated server-side; customers can't list them.
create policy "discounts: admin" on public.discounts
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "discount_products: admin" on public.discount_products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "discount_collections: admin" on public.discount_collections
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "discount_usage: admin read" on public.discount_usage
  for select to authenticated using ((select public.is_admin()));

-- ---------- Orders & payments ----------
-- Created by server code (service role). Customers read their own; admins read/update all.
create policy "orders: read own or admin" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "orders: admin update" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "order_items: read own or admin" on public.order_items
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
    or (select public.is_admin())
  );

create policy "order_status_history: read own or admin" on public.order_status_history
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
    or (select public.is_admin())
  );

create policy "payments: read own or admin" on public.payments
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
    or (select public.is_admin())
  );

create policy "payment_events: admin read" on public.payment_events
  for select to authenticated using ((select public.is_admin()));

create policy "bank_transfer_submissions: read own or admin" on public.bank_transfer_submissions
  for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
    or (select public.is_admin())
  );
create policy "bank_transfer_submissions: admin update" on public.bank_transfer_submissions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Reviews ----------
create policy "reviews: public read approved" on public.reviews
  for select using (status = 'approved');
create policy "reviews: read own" on public.reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy "reviews: insert own" on public.reviews
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "reviews: delete own" on public.reviews
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "reviews: admin all" on public.reviews
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Customers can only supply these columns; status / verified flags are set by the trigger.
revoke insert, update on public.reviews from anon, authenticated;
grant insert (product_id, author_name, rating, title, body) on public.reviews to authenticated;
grant update (status) on public.reviews to authenticated; -- only usable by admins via RLS

-- ---------- Settings, rates, newsletter ----------
create policy "store_settings: public read" on public.store_settings for select using (true);
create policy "store_settings: admin update" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "exchange_rates: public read" on public.exchange_rates for select using (true);
create policy "exchange_rates: admin write" on public.exchange_rates
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Anyone may subscribe; nobody but admins can read the list.
create policy "newsletter: subscribe" on public.newsletter_subscribers
  for insert to anon, authenticated with check (is_active and unsubscribed_at is null);
create policy "newsletter: admin" on public.newsletter_subscribers
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke insert on public.newsletter_subscribers from anon, authenticated;
grant insert (email, source) on public.newsletter_subscribers to anon, authenticated;

-- rate_limits: no policies → no client access at all (service role only).
