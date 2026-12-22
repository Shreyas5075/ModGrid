-- =====================================================================
-- ModGrid — Phase 4 Road-Legal Hardening (Denied Keywords + DB Trigger)
-- Blocks prohibited items at Postgres level even if API validation is bypassed.
-- =====================================================================

create table if not exists public.denied_category_keywords (
  id uuid primary key default gen_random_uuid(),
  keyword text not null unique,
  reason text not null,
  source_rule text not null default 'MV Act / CMVR / MoRTH',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.denied_category_keywords enable row level security;

create policy "denied_keywords_public_read" on public.denied_category_keywords
  for select using (true);
create policy "denied_keywords_admin_all" on public.denied_category_keywords
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

insert into public.denied_category_keywords (keyword, reason, source_rule) values
  ('siren', 'Emergency sirens banned on private vehicles', 'CMVR Rule 119'),
  ('police flasher', 'Police/red-blue strobes banned', 'CMVR Rule 108'),
  ('red/blue strobe', 'Red/blue strobes banned', 'CMVR Rule 108'),
  ('flame kit', 'Exhaust flame kits are hazardous and non-compliant', 'MV Act Sec 52 / 190'),
  ('multi-tone horn', 'Loud/multi-tone horns banned', 'CMVR Rule 119'),
  ('fake govt', 'Fake government plates/stickers banned', 'MV Act Sec 177 / IPC'),
  ('sunfilm', 'Aftermarket window tint/sunfilm banned of any VLT', 'CMVR Rule 100 / SC 2012'),
  ('window tint', 'Aftermarket window tint/sunfilm banned', 'CMVR Rule 100 / SC 2012'),
  ('bull bar', 'Metal bull bars / crash guards interfere with airbags', 'MoRTH Directive / SC'),
  ('crash guard', 'Metal bull bars / crash guards banned', 'MoRTH Directive / SC')
on conflict (keyword) do nothing;

-- Upgrade publish guardrail trigger to scan denied_category_keywords
create or replace function public.enforce_product_publish_guardrails()
returns trigger
language plpgsql
as $$
declare
  v_denied boolean;
  v_hit text;
  v_haystack text;
begin
  select is_denied_category into v_denied from public.categories where id = new.category_id;
  v_haystack := lower(coalesce(new.title, '') || ' ' || coalesce(new.subtitle, '') || ' ' || coalesce(new.description, ''));

  select keyword into v_hit
  from public.denied_category_keywords
  where is_active = true and position(lower(keyword) in v_haystack) > 0
  limit 1;

  if new.status = 'published' then
    if coalesce(v_denied, false) then
      raise exception 'Cannot publish product in a denied category';
    end if;
    if v_hit is not null then
      raise exception 'Cannot publish product matching restricted keyword: %', v_hit;
    end if;
    if new.legal_status is null then
      raise exception 'Cannot publish product without an explicit legal_status';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;
