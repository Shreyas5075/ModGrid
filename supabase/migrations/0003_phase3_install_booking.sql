-- =====================================================================
-- ModGrid — Phase 3 Install Booking Schema (Supabase Postgres + RLS)
-- Installation services use SAC 998729 (18% GST).
-- =====================================================================

do $$ begin
  create type public.booking_status as enum ('pending', 'assigned', 'accepted', 'in_progress', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

create table if not exists public.workshops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  city text not null,
  district text not null,
  state text not null default 'Karnataka',
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  address text not null,
  phone text not null,
  working_hours jsonb not null default '{"mon_sat":"09:30–19:30","sun":"Closed"}'::jsonb,
  services text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.workshop_category_pricing (
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  install_price_paise integer not null check (install_price_paise >= 0),
  sac_code text not null default '998729',
  gst_rate numeric(4,2) not null default 18.00,
  duration_mins integer not null default 60 check (duration_mins > 0),
  primary key (workshop_id, category_id)
);

create table if not exists public.workshop_slots (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  slot_date date not null,
  window_label text not null,
  capacity integer not null default 2 check (capacity > 0),
  booked_count integer not null default 0 check (booked_count >= 0 and booked_count <= capacity),
  unique (workshop_id, slot_date, window_label)
);

create table if not exists public.install_bookings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_number text not null,
  workshop_id uuid not null references public.workshops(id) on delete restrict,
  slot_id uuid null references public.workshop_slots(id) on delete set null,
  scheduled_date date not null,
  window_label text not null,
  price_paise integer not null check (price_paise >= 0),
  sac_code text not null default '998729',
  gst_rate numeric(4,2) not null default 18.00,
  taxable_paise integer not null default 0,
  cgst_paise integer not null default 0,
  sgst_paise integer not null default 0,
  igst_paise integer not null default 0,
  status public.booking_status not null default 'assigned',
  partner_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_install_bookings_workshop on public.install_bookings(workshop_id);
create index if not exists idx_install_bookings_order on public.install_bookings(order_id);

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email', 'whatsapp')),
  template text not null,
  recipient_masked text not null,
  status text not null default 'stub_sent',
  provider text not null default 'stub',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable RLS
alter table public.workshops enable row level security;
alter table public.workshop_category_pricing enable row level security;
alter table public.workshop_slots enable row level security;
alter table public.install_bookings enable row level security;
alter table public.notification_logs enable row level security;

create policy "workshops_public_read" on public.workshops for select using (is_active = true or public.current_user_role() = 'admin');
create policy "workshops_admin_all" on public.workshops for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "workshop_pricing_public_read" on public.workshop_category_pricing for select using (true);
create policy "workshop_pricing_admin_all" on public.workshop_category_pricing for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "workshop_slots_public_read" on public.workshop_slots for select using (true);
create policy "workshop_slots_admin_all" on public.workshop_slots for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

-- Bookings: owner sees own, partner sees own workshop, admin sees all
create policy "bookings_scoped_select" on public.install_bookings for select using (
  public.current_user_role() = 'admin'
  or exists (select 1 from public.orders o where o.id = install_bookings.order_id and o.user_id = auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'partner_workshop' and p.workshop_id = install_bookings.workshop_id
  )
);
create policy "bookings_admin_all" on public.install_bookings for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "notification_logs_admin_read" on public.notification_logs for select
  using (public.current_user_role() = 'admin');
