-- =====================================================================
-- ModGrid — Phase 5 Trust Content (Real Installed Photos + Verified Reviews)
-- =====================================================================

do $$ begin
  create type public.moderation_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

create table if not exists public.installed_photos (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  vehicle_generation_id uuid null references public.vehicle_generations(id) on delete set null,
  user_id uuid null references public.profiles(id) on delete set null,
  storage_path text not null,
  caption text not null default '',
  consent_given_at timestamptz not null,
  consent_text_version text not null default 'v1-2026',
  moderation_status public.moderation_status not null default 'pending',
  is_admin_upload boolean not null default false,
  moderated_by uuid null references public.profiles(id) on delete set null,
  moderated_at timestamptz null,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_item_id uuid not null unique references public.order_items(id) on delete restrict,
  rating smallint not null check (rating >= 1 and rating <= 5),
  title text not null,
  body text not null,
  moderation_status public.moderation_status not null default 'pending',
  moderated_by uuid null references public.profiles(id) on delete set null,
  moderated_at timestamptz null,
  created_at timestamptz not null default now()
);

alter table public.installed_photos enable row level security;
alter table public.reviews enable row level security;

create policy "installed_photos_public_approved" on public.installed_photos for select using (
  moderation_status = 'approved'
  or user_id = auth.uid()
  or public.current_user_role() = 'admin'
);
create policy "installed_photos_owner_insert" on public.installed_photos for insert
  with check (user_id = auth.uid() and moderation_status = 'pending');
create policy "installed_photos_owner_delete" on public.installed_photos for delete
  using (user_id = auth.uid() or public.current_user_role() = 'admin');
create policy "installed_photos_admin_all" on public.installed_photos for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

create policy "reviews_public_approved" on public.reviews for select using (
  moderation_status = 'approved'
  or user_id = auth.uid()
  or public.current_user_role() = 'admin'
);
create policy "reviews_verified_buyer_insert" on public.reviews for insert with check (
  user_id = auth.uid()
  and moderation_status = 'pending'
  and exists (
    select 1 from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.id = reviews.order_item_id
      and oi.product_id = reviews.product_id
      and o.user_id = auth.uid()
      and o.status = 'delivered'
  )
);
create policy "reviews_admin_all" on public.reviews for all
  using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');
