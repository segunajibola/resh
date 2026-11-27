-- =====================================================================
-- RESH — core schema
--
-- Conventions
--   * UUID primary keys (gen_random_uuid()).
--   * Money is BIGINT in minor units (kobo for NGN). No floats.
--   * created_at / updated_at on mutable tables (updated_at via trigger).
--   * Order items snapshot product data so later edits never change history.
--   * Row Level Security is enabled on every table in 20261127000002_rls.sql.
-- =====================================================================

-- ---------- Enums ----------
create type public.user_role as enum ('customer', 'admin');
create type public.product_gender as enum ('men', 'women', 'unisex');
create type public.product_status as enum ('draft', 'published', 'archived');
create type public.order_status as enum ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'awaiting_verification', 'pay_on_delivery');
create type public.payment_method as enum ('paystack', 'flutterwave', 'bank_transfer', 'pay_on_delivery');
create type public.discount_type as enum ('percentage', 'fixed');
create type public.discount_scope as enum ('all', 'products', 'collections');
create type public.review_status as enum ('pending', 'approved', 'hidden');
create type public.inventory_reason as enum ('initial', 'restock', 'sale', 'cancellation', 'return', 'adjustment', 'damage');
create type public.transfer_status as enum ('submitted', 'approved', 'rejected');

-- ---------- Helpers ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Profiles (1:1 with auth.users) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 30),
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role) where role = 'admin';

/**
 * True when the current request's user is an admin.
 * SECURITY DEFINER so it can read profiles without recursing through RLS.
 */
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text check (char_length(label) <= 40),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  line1 text not null check (char_length(line1) between 3 and 200),
  line2 text check (char_length(line2) <= 200),
  city text not null check (char_length(city) between 2 and 80),
  state text not null check (char_length(state) between 2 and 80),
  country text not null default 'NG' check (char_length(country) = 2),
  postal_code text check (char_length(postal_code) <= 20),
  delivery_instructions text check (char_length(delivery_instructions) <= 500),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
-- At most one default address per customer.
create unique index addresses_one_default_idx on public.addresses (user_id) where is_default;

-- ---------- Catalogue ----------
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  description text,
  logo_url text,
  -- RESH's own label vs. designer brands it stocks.
  is_house_brand boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  singular_name text not null check (char_length(singular_name) between 1 and 80),
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  description text,
  image_url text,
  image_alt text,
  sort_order int not null default 0,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  brand_id uuid not null references public.brands (id) on delete restrict,
  category_id uuid not null references public.categories (id) on delete restrict,
  gender public.product_gender not null default 'unisex',
  tagline text check (char_length(tagline) <= 200),
  description text,
  notes_top text[] not null default '{}',
  notes_heart text[] not null default '{}',
  notes_base text[] not null default '{}',
  status public.product_status not null default 'draft',
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  -- Denormalised counters, maintained by triggers / order processing.
  sales_count int not null default 0 check (sales_count >= 0),
  rating_average numeric(2, 1) not null default 0 check (rating_average between 0 and 5),
  rating_count int not null default 0 check (rating_count >= 0),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_idx on public.products (status);
create index products_brand_idx on public.products (brand_id);
create index products_category_idx on public.products (category_id);
create index products_gender_idx on public.products (gender);
create index products_created_idx on public.products (created_at desc);
create index products_best_seller_idx on public.products (is_best_seller) where is_best_seller;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  -- Path inside the product-images bucket when uploaded via the admin (null for external/demo URLs).
  storage_path text,
  alt text not null default '',
  width int check (width > 0),
  height int check (height > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.product_collections (
  product_id uuid not null references public.products (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  sort_order int not null default 0,
  primary key (product_id, collection_id)
);
create index product_collections_collection_idx on public.product_collections (collection_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique check (char_length(sku) between 1 and 64),
  label text not null check (char_length(label) between 1 and 40), -- e.g. "6ml"
  size_ml numeric(7, 2) check (size_ml > 0),
  price bigint not null check (price >= 0),
  compare_at_price bigint check (compare_at_price is null or compare_at_price > price),
  stock int not null default 0 check (stock >= 0),
  low_stock_threshold int not null default 5 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, label)
);
create index product_variants_product_idx on public.product_variants (product_id, sort_order);
create index product_variants_price_idx on public.product_variants (price);

-- ---------- Carts & wishlists ----------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity int not null check (quantity between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.wishlist_items (
  wishlist_id uuid not null references public.wishlists (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (wishlist_id, product_id)
);

-- ---------- Delivery ----------
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  description text,
  country text not null default 'NG' check (char_length(country) = 2),
  -- Nigerian states (or regions) the zone covers; empty = whole country.
  states text[] not null default '{}',
  fee bigint not null check (fee >= 0),
  free_delivery_threshold bigint check (free_delivery_threshold > 0),
  -- Only shown to customers when the admin sets them.
  estimated_days_min int check (estimated_days_min >= 0),
  estimated_days_max int check (estimated_days_max >= estimated_days_min),
  allows_pay_on_delivery boolean not null default false,
  is_international boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Discounts ----------
create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[A-Z0-9_-]{3,32}$'), -- stored upper-case
  description text,
  type public.discount_type not null,
  -- percentage: 1–100; fixed: minor units
  value bigint not null check (value > 0),
  scope public.discount_scope not null default 'all',
  min_order_amount bigint not null default 0 check (min_order_amount >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit int check (usage_limit > 0),
  usage_limit_per_customer int check (usage_limit_per_customer > 0),
  times_used int not null default 0 check (times_used >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (type <> 'percentage' or value <= 100),
  check (expires_at is null or starts_at is null or expires_at > starts_at)
);
create unique index discounts_code_idx on public.discounts (code);

create table public.discount_products (
  discount_id uuid not null references public.discounts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (discount_id, product_id)
);

create table public.discount_collections (
  discount_id uuid not null references public.discounts (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  primary key (discount_id, collection_id)
);

-- ---------- Orders ----------
create sequence public.order_number_seq start 100001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('RSH-' || nextval('public.order_number_seq')),
  -- Null for guest checkout.
  user_id uuid references public.profiles (id) on delete set null,
  -- Prevents duplicate orders from double-submits / retries.
  idempotency_key uuid not null unique,
  -- Customer & delivery snapshot
  email text not null check (char_length(email) between 3 and 254),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  country text not null default 'NG',
  delivery_instructions text check (char_length(delivery_instructions) <= 500),
  delivery_zone_id uuid references public.delivery_zones (id) on delete set null,
  delivery_zone_name text,
  -- Status (order and payment are independent)
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'pending',
  payment_method public.payment_method not null,
  -- Money, in the CHARGED currency
  currency char(3) not null default 'NGN',
  subtotal bigint not null check (subtotal >= 0),
  discount_amount bigint not null default 0 check (discount_amount >= 0),
  delivery_fee bigint not null default 0 check (delivery_fee >= 0),
  total bigint not null check (total >= 0),
  discount_id uuid references public.discounts (id) on delete set null,
  discount_code text,
  -- What the customer was shown, if they browsed in another currency (display only)
  display_currency char(3),
  display_exchange_rate numeric(18, 8),
  -- Fulfilment
  tracking_carrier text,
  tracking_number text,
  tracking_url text,
  customer_notes text check (char_length(customer_notes) <= 500),
  admin_notes text,
  placed_at timestamptz not null default now(),
  paid_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total = subtotal - discount_amount + delivery_fee),
  check (discount_amount <= subtotal)
);
create index orders_user_idx on public.orders (user_id, placed_at desc);
create index orders_status_idx on public.orders (status);
create index orders_payment_status_idx on public.orders (payment_status);
create index orders_placed_idx on public.orders (placed_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  -- Snapshot at time of purchase
  product_name text not null,
  brand_name text not null,
  variant_label text not null,
  sku text not null,
  image_url text,
  unit_price bigint not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  line_total bigint not null,
  created_at timestamptz not null default now(),
  check (line_total = unit_price * quantity)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status,
  payment_status public.payment_status,
  note text,
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  change int not null check (change <> 0),
  stock_after int not null check (stock_after >= 0),
  reason public.inventory_reason not null,
  note text,
  order_id uuid references public.orders (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index inventory_movements_variant_idx on public.inventory_movements (variant_id, created_at desc);

-- ---------- Payments ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider public.payment_method not null,
  -- Our reference sent to the provider (unique per attempt).
  reference text not null unique,
  provider_transaction_id text,
  status public.payment_status not null default 'pending',
  -- Amount/currency as REPORTED BY THE PROVIDER after verification.
  amount bigint not null check (amount >= 0),
  currency char(3) not null,
  channel text,
  gateway_response text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

-- Webhook events we've processed — makes webhook handling idempotent.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider public.payment_method not null,
  event_id text not null,
  event_type text not null,
  reference text,
  payload jsonb not null,
  processed_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table public.bank_transfer_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  payer_name text not null check (char_length(payer_name) between 2 and 120),
  bank_name text not null check (char_length(bank_name) between 2 and 80),
  amount bigint not null check (amount > 0),
  transfer_reference text check (char_length(transfer_reference) <= 80),
  transferred_at timestamptz,
  note text check (char_length(note) <= 500),
  status public.transfer_status not null default 'submitted',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index bank_transfer_submissions_order_idx on public.bank_transfer_submissions (order_id);

create table public.discount_usage (
  id uuid primary key default gen_random_uuid(),
  discount_id uuid not null references public.discounts (id) on delete cascade,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  email text not null,
  amount bigint not null check (amount >= 0),
  created_at timestamptz not null default now()
);
create index discount_usage_discount_idx on public.discount_usage (discount_id);
create index discount_usage_user_idx on public.discount_usage (discount_id, user_id);

-- ---------- Reviews ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  -- Null only for imported/legacy reviews; customers always have one.
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  author_name text not null check (char_length(author_name) between 1 and 60),
  rating smallint not null check (rating between 1 and 5),
  title text not null check (char_length(title) between 2 and 120),
  body text not null check (char_length(body) between 10 and 2000),
  status public.review_status not null default 'pending',
  verified_purchase boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One review per customer per product.
  unique (product_id, user_id)
);
create index reviews_product_idx on public.reviews (product_id, status, created_at desc);

-- ---------- Settings & misc ----------
create table public.store_settings (
  -- Singleton row.
  id boolean primary key default true check (id),
  store_name text not null default 'RESH',
  logo_url text,
  contact_email text,
  whatsapp_number text not null default '2348137123400' check (whatsapp_number ~ '^[0-9]{8,15}$'),
  announcement text check (char_length(announcement) <= 200),
  social_links jsonb not null default '[]'::jsonb,
  default_currency char(3) not null default 'NGN',
  -- Currencies that can actually be CHARGED (must be supported by the enabled providers + merchant account).
  checkout_currencies text[] not null default '{NGN}',
  -- Currencies shown as estimates only.
  display_currencies text[] not null default '{NGN}',
  exchange_rate_source text,
  paystack_enabled boolean not null default false,
  flutterwave_enabled boolean not null default false,
  bank_transfer_enabled boolean not null default false,
  bank_name text,
  bank_account_name text,
  bank_account_number text check (bank_account_number ~ '^[0-9]{10}$'),
  bank_transfer_instructions text,
  pay_on_delivery_enabled boolean not null default false,
  whatsapp_checkout_enabled boolean not null default true,
  international_shipping_enabled boolean not null default false,
  low_stock_threshold int not null default 5,
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (true);

create table public.exchange_rates (
  base char(3) not null,
  quote char(3) not null,
  rate numeric(18, 8) not null check (rate > 0),
  source text not null,
  fetched_at timestamptz not null,
  primary key (base, quote)
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  source text not null default 'website' check (char_length(source) <= 40),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);
create unique index newsletter_subscribers_email_idx on public.newsletter_subscribers (lower(email));

-- Fixed-window rate limiter storage (service role only).
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 1,
  primary key (key, window_start)
);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'addresses', 'brands', 'categories', 'collections', 'products', 'product_variants',
    'carts', 'cart_items', 'delivery_zones', 'discounts', 'orders', 'payments', 'reviews', 'store_settings'
  ] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;
