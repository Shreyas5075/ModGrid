-- =====================================================================
-- ModGrid — Phase 1 Core Store Schema (Supabase Postgres + RLS)
-- Money is ALWAYS stored as integer INR paise (GST-inclusive).
-- Seller GST state default: Karnataka (29).
-- =====================================================================

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type public.user_role as enum ('customer', 'admin', 'partner_workshop');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.legal_status as enum ('road_legal', 'needs_rto_approval', 'off_road_only');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('razorpay', 'cod');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'authorized', 'paid', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum ('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'returned', 'refunded');
exception when duplicate_object then null; end $$;

-- Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  workshop_id uuid null,
  full_name text not null default '',
  phone text null,
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'kn', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Security definer role helper to avoid RLS recursion
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Prevent non-admin users from escalating their own role
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       and public.current_user_role() is distinct from 'admin' then
      raise exception 'Only admins can change user role';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
before update on public.profiles
for each row execute function public.prevent_role_escalation();

-- Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  image_url text not null default '',
  hsn_default text not null,
  gst_rate_default numeric(4,2) not null default 18.00 check (gst_rate_default >= 0 and gst_rate_default <= 28),
  install_base_price_paise integer not null default 0 check (install_base_price_paise >= 0),
  is_denied_category boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid not null references public.categories(id) on delete restrict,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  brand_label text not null default 'ModGrid Curated',
  hsn_code text not null,
  gst_rate numeric(4,2) not null default 18.00 check (gst_rate >= 0 and gst_rate <= 28),
  legal_status public.legal_status null,
  legal_status_note text not null default '',
  legal_status_verified_by uuid null references public.profiles(id) on delete set null,
  legal_status_verified_at timestamptz null,
  is_fitment_universal boolean not null default false,
  is_ai_preview_enabled boolean not null default false,
  status public.product_status not null default 'draft',
  install_required boolean not null default false,
  featured boolean not null default false,
  specs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_status on public.products(status);
create index if not exists idx_products_legal_status on public.products(legal_status);

-- Product guardrail trigger (Phase 1 baseline; Phase 4 adds keyword table)
create or replace function public.enforce_product_publish_guardrails()
returns trigger
language plpgsql
as $$
declare
  v_denied boolean;
begin
  select is_denied_category into v_denied from public.categories where id = new.category_id;
  if new.status = 'published' then
    if coalesce(v_denied, false) then
      raise exception 'Cannot publish product in a denied category';
    end if;
    if new.legal_status is null then
      raise exception 'Cannot publish product without an explicit legal_status';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_product_publish_guardrails on public.products;
create trigger trg_product_publish_guardrails
before insert or update on public.products
for each row execute function public.enforce_product_publish_guardrails();

-- Product variants (price_paise is GST-inclusive)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  label text not null,
  finish text not null,
  colour_name text not null,
  colour_hex text not null default '#1F2937',
  mrp_paise integer not null check (mrp_paise > 0),
  price_paise integer not null check (price_paise > 0 and price_paise <= mrp_paise),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  weight_grams integer not null default 500 check (weight_grams > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_variants_product on public.product_variants(product_id);

-- Product images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid null references public.product_variants(id) on delete set null,
  storage_path text not null,
  alt_text text not null,
  is_real_installed_photo boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id);

-- Serviceable pincodes (stubbed courier DB)
create table if not exists public.serviceable_pincodes (
  pincode text primary key check (pincode ~ '^[1-9][0-9]{5}$'),
  city text not null,
  district text not null,
  state text not null,
  cod_allowed boolean not null default true,
  eta_days_min smallint not null check (eta_days_min >= 1),
  eta_days_max smallint not null check (eta_days_max >= eta_days_min),
  local_install_hub boolean not null default false
);

-- Store settings
create table if not exists public.store_settings (
  key text primary key,
  value_json jsonb not null,
  updated_by uuid null references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Addresses (authenticated users)
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null,
  district text not null default '',
  state text not null,
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  created_at timestamptz not null default now()
);

-- Order number sequence
create sequence if not exists public.order_number_seq start 1001;
create sequence if not exists public.invoice_number_seq start 1001;

-- Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid null references public.profiles(id) on delete set null,
  guest_token_hash text null,
  guest_email text not null,
  guest_phone text not null,
  shipping_address jsonb not null,
  place_of_supply_state text not null,
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  razorpay_order_id text null unique,
  razorpay_payment_id text null unique,
  cod_otp_verified_at timestamptz null,
  status public.order_status not null default 'placed',
  subtotal_paise integer not null check (subtotal_paise >= 0),
  install_total_paise integer not null default 0 check (install_total_paise >= 0),
  shipping_paise integer not null default 0 check (shipping_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  gst_total_paise integer not null check (gst_total_paise >= 0),
  grand_total_paise integer not null check (grand_total_paise >= 0),
  invoice_number text null unique,
  invoice_storage_path text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created on public.orders(created_at desc);

-- Order items (tax & SKU snapshots locked at order creation)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  title_snapshot text not null,
  variant_label_snapshot text not null,
  sku_snapshot text not null,
  hsn_code text not null,
  gst_rate numeric(4,2) not null,
  qty integer not null check (qty > 0),
  unit_price_paise integer not null check (unit_price_paise > 0),
  line_total_paise integer not null check (line_total_paise > 0),
  taxable_paise integer not null check (taxable_paise >= 0),
  cgst_paise integer not null default 0 check (cgst_paise >= 0),
  sgst_paise integer not null default 0 check (sgst_paise >= 0),
  igst_paise integer not null default 0 check (igst_paise >= 0),
  vehicle_snapshot jsonb null,
  fitment_status_snapshot text not null default 'unverified',
  fits_or_free_return_eligible boolean not null default false
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- Order status events
create table if not exists public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status null,
  to_status public.order_status not null,
  actor_id uuid null references public.profiles(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Payment webhook idempotency log
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz not null default now()
);

-- Security audit logs
create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid null references public.profiles(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Atomic stock decrement helper (called from server/service_role only)
create or replace function public.decrement_variant_stock(p_variant_id uuid, p_qty integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.product_variants
  set stock_qty = stock_qty - p_qty
  where id = p_variant_id and stock_qty >= p_qty;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

-- =====================================================================
-- Row Level Security (enabled on EVERY table)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.serviceable_pincodes enable row level security;
alter table public.store_settings enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_events enable row level security;
alter table public.payment_events enable row level security;
alter table public.security_audit_logs enable row level security;

-- Profiles policies
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.current_user_role() = 'admin');

-- Public catalog read policies
create policy "categories_public_read" on public.categories
  for select using (true);
create policy "categories_admin_all" on public.categories
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "products_public_published_read" on public.products
  for select using (status = 'published' or public.current_user_role() = 'admin');
create policy "products_admin_all" on public.products
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "variants_public_read" on public.product_variants
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
        and (p.status = 'published' or public.current_user_role() = 'admin')
    )
  );
create policy "variants_admin_all" on public.product_variants
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "images_public_read" on public.product_images
  for select using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and (p.status = 'published' or public.current_user_role() = 'admin')
    )
  );
create policy "images_admin_all" on public.product_images
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "pincodes_public_read" on public.serviceable_pincodes
  for select using (true);
create policy "pincodes_admin_all" on public.serviceable_pincodes
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Settings: admin only (public subset served via API)
create policy "settings_admin_all" on public.store_settings
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Addresses: owner only
create policy "addresses_owner_all" on public.addresses
  for all using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid() or public.current_user_role() = 'admin');

-- Orders: NO anon SELECT (guest tracking runs through verified token server route!)
create policy "orders_owner_or_admin_select" on public.orders
  for select using (user_id = auth.uid() or public.current_user_role() = 'admin');
create policy "orders_admin_modify" on public.orders
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "order_items_owner_or_admin_select" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.current_user_role() = 'admin')
    )
  );
create policy "order_items_admin_all" on public.order_items
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "order_events_owner_or_admin_select" on public.order_status_events
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_status_events.order_id
        and (o.user_id = auth.uid() or public.current_user_role() = 'admin')
    )
  );
create policy "order_events_admin_all" on public.order_status_events
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Payment events & audit logs: admin read only (writes via service_role)
create policy "payment_events_admin_read" on public.payment_events
  for select using (public.current_user_role() = 'admin');
create policy "audit_logs_admin_read" on public.security_audit_logs
  for select using (public.current_user_role() = 'admin');

-- Storage buckets (run once in Supabase dashboard or CLI)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('gst-invoices', 'gst-invoices', false)
on conflict (id) do nothing;

create policy "product_images_bucket_public_read" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "product_images_bucket_admin_write" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.current_user_role() = 'admin');
create policy "product_images_bucket_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.current_user_role() = 'admin');
create policy "gst_invoices_bucket_admin_read" on storage.objects
  for select using (bucket_id = 'gst-invoices' and public.current_user_role() = 'admin');
