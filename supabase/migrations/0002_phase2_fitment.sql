-- =====================================================================
-- ModGrid — Phase 2 Fitment Engine Schema (Supabase Postgres + RLS)
-- 4-level vehicle hierarchy: make > model > generation > variant
-- =====================================================================

do $$ begin
  create type public.fitment_status as enum ('verified', 'unverified', 'incompatible');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.csv_import_type as enum ('vehicles', 'fitments');
exception when duplicate_object then null; end $$;

create table if not exists public.vehicle_makes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  country_label text not null default 'India',
  created_at timestamptz not null default now()
);

create table if not exists public.vehicle_models (
  id uuid primary key default gen_random_uuid(),
  make_id uuid not null references public.vehicle_makes(id) on delete cascade,
  name text not null,
  slug text not null unique,
  body_style text not null default 'SUV',
  demand_profile text not null default 'Both',
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_models_make on public.vehicle_models(make_id);

create table if not exists public.vehicle_generations (
  id uuid primary key default gen_random_uuid(),
  model_id uuid not null references public.vehicle_models(id) on delete cascade,
  label text not null,
  slug text not null unique,
  year_from smallint not null check (year_from >= 1995 and year_from <= 2035),
  year_to smallint null check (year_to is null or year_to >= year_from),
  facelift_tag text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_generations_model on public.vehicle_generations(model_id);

create table if not exists public.vehicle_variants (
  id uuid primary key default gen_random_uuid(),
  generation_id uuid not null references public.vehicle_generations(id) on delete cascade,
  trim_name text not null,
  fuel_type text not null default 'Petrol',
  transmission text not null default 'MT/AT',
  year_from smallint not null,
  year_to smallint null check (year_to is null or year_to >= year_from),
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_variants_gen on public.vehicle_variants(generation_id);

create table if not exists public.product_vehicle_fitments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  generation_id uuid not null references public.vehicle_generations(id) on delete cascade,
  variant_id uuid null references public.vehicle_variants(id) on delete cascade,
  compatibility_status public.fitment_status not null default 'unverified',
  fitment_notes text not null default '',
  requires_drilling boolean not null default false,
  verified_by uuid null references public.profiles(id) on delete set null,
  verified_at timestamptz null,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_fitment_unique_gen_variant
  on public.product_vehicle_fitments (
    product_id,
    generation_id,
    coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

create index if not exists idx_fitments_generation on public.product_vehicle_fitments(generation_id);
create index if not exists idx_fitments_product on public.product_vehicle_fitments(product_id);

create table if not exists public.user_garage_vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  generation_id uuid not null references public.vehicle_generations(id) on delete cascade,
  variant_id uuid null references public.vehicle_variants(id) on delete set null,
  year smallint not null check (year >= 1995 and year <= 2035),
  nickname text not null default '',
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_garage_user on public.user_garage_vehicles(user_id);

create table if not exists public.fitment_csv_imports (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid null references public.profiles(id) on delete set null,
  import_type public.csv_import_type not null,
  total_rows integer not null default 0,
  succeeded_rows integer not null default 0,
  failed_rows integer not null default 0,
  error_report_path text null,
  created_at timestamptz not null default now()
);

-- Enable RLS on every Phase 2 table
alter table public.vehicle_makes enable row level security;
alter table public.vehicle_models enable row level security;
alter table public.vehicle_generations enable row level security;
alter table public.vehicle_variants enable row level security;
alter table public.product_vehicle_fitments enable row level security;
alter table public.user_garage_vehicles enable row level security;
alter table public.fitment_csv_imports enable row level security;

-- Public read catalog hierarchy
create policy "vehicle_makes_public_read" on public.vehicle_makes for select using (true);
create policy "vehicle_makes_admin_all" on public.vehicle_makes for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "vehicle_models_public_read" on public.vehicle_models for select using (true);
create policy "vehicle_models_admin_all" on public.vehicle_models for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "vehicle_generations_public_read" on public.vehicle_generations for select using (true);
create policy "vehicle_generations_admin_all" on public.vehicle_generations for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "vehicle_variants_public_read" on public.vehicle_variants for select using (true);
create policy "vehicle_variants_admin_all" on public.vehicle_variants for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "fitments_public_read" on public.product_vehicle_fitments for select using (true);
create policy "fitments_admin_all" on public.product_vehicle_fitments for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

-- Garage strictly scoped to owner
create policy "user_garage_owner_all" on public.user_garage_vehicles for all
  using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid() or public.current_user_role() = 'admin');

-- CSV import logs: admin only
create policy "csv_imports_admin_all" on public.fitment_csv_imports for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');
