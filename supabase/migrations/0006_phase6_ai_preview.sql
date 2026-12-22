-- =====================================================================
-- ModGrid — Phase 6 AI Preview (Feature-Flagged OFF by Default)
-- Strictly capped to 10 products. 30-day auto-purge + instant delete.
-- =====================================================================

create table if not exists public.ai_preview_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 5242880),
  exif_stripped boolean not null default true,
  consent_given_at timestamptz not null,
  expires_at timestamptz not null default (now() + interval '30 days'),
  deleted_at timestamptz null,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_preview_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  upload_id uuid not null references public.ai_preview_uploads(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  model_name text not null,
  provider text not null,
  status text not null check (status in ('queued', 'succeeded', 'failed', 'fallback')),
  output_storage_path text null,
  watermarked boolean not null default true,
  estimated_cost_paise integer not null default 0,
  latency_ms integer not null default 0,
  error_code text null,
  created_at timestamptz not null default now()
);

alter table public.ai_preview_uploads enable row level security;
alter table public.ai_preview_jobs enable row level security;

create policy "ai_uploads_owner_all" on public.ai_preview_uploads for all
  using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid());

create policy "ai_jobs_owner_select" on public.ai_preview_jobs for select
  using (user_id = auth.uid() or public.current_user_role() = 'admin');

-- Enforce max 10 AI-preview-enabled products
create or replace function public.enforce_ai_preview_cap()
returns trigger
language plpgsql
as $$
declare
  v_count integer;
begin
  if new.is_ai_preview_enabled = true then
    select count(*) into v_count
    from public.products
    where is_ai_preview_enabled = true and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
    if v_count >= 10 then
      raise exception 'AI preview can only be enabled on up to 10 products';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_ai_preview_cap on public.products;
create trigger trg_ai_preview_cap
before insert or update on public.products
for each row execute function public.enforce_ai_preview_cap();
