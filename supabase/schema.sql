-- ============================================================================
-- DawaUP — Supabase (PostgreSQL) Production Schema
-- Run this script once in your Supabase SQL Editor.
-- Covers: Multi-tenant shops, high-SKU medicines, audit logs, onboarding leads,
--         fast mobile search indexes, RLS policies, and photo storage bucket.
-- ============================================================================

-- Extensions
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ============================================================================
-- 1. SHOPS (Each retail medical store or hospital pharmacy tenant)
-- ============================================================================
create table if not exists public.shops (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique,
  custom_domain       text unique,
  name                text not null,
  city                text not null default 'Uttar Pradesh',
  district            text not null default '',
  shop_type           text not null default 'retail' check (shop_type in ('retail', 'hospital')),
  template            text not null default 'emerald' check (template in ('emerald', 'navy', 'teal', 'saffron', 'indigo', 'minimal')),
  plan_tier           text not null default 'starter' check (plan_tier in ('budget', 'starter', 'autosync', 'enterprise')),
  form_20             text not null,
  form_21             text not null,
  owner_name          text not null,
  address             text not null,
  phone               text not null,
  email               text not null default '',
  timings             text not null default '9:00 AM – 10:00 PM',
  pharmacist_name     text not null,
  pharmacist_qual     text not null default 'B.Pharm',
  uppc_reg_no         text not null,
  pharmacist_photo_url text not null default '',
  pharmacist_consent  boolean not null default true,
  portal_pin_hash     text not null default '',
  subscription_status text not null default 'active' check (subscription_status in ('active', 'grace', 'suspended')),
  renewal_date        date not null default (current_date + interval '1 year')::date,
  is_published        boolean not null default true,
  stock_last_updated  timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists idx_shops_slug on public.shops (slug);
create index if not exists idx_shops_custom_domain on public.shops (custom_domain) where custom_domain is not null;
create index if not exists idx_shops_published on public.shops (is_published);

-- ============================================================================
-- 2. MEDICINES (Indexed per shop for instant mobile QR search on 8,000+ SKUs)
-- ============================================================================
create table if not exists public.medicines (
  id              uuid primary key default gen_random_uuid(),
  shop_id         uuid not null references public.shops(id) on delete cascade,
  brand           text not null,
  generic_salt    text not null default '-',
  manufacturer    text not null default '-',
  ptr             numeric(10, 2) not null default 0,
  ptc             numeric(10, 2) not null default 0,
  mrp             numeric(10, 2) not null default 0,
  status          text not null default 'Available' check (status in ('Available', 'Low Stock', 'Out of Stock', '-')),
  updated_at      timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

create index if not exists idx_medicines_shop_status on public.medicines (shop_id, status);
create index if not exists idx_medicines_brand_trgm on public.medicines using gin (brand gin_trgm_ops);
create index if not exists idx_medicines_generic_trgm on public.medicines using gin (generic_salt gin_trgm_ops);
create index if not exists idx_medicines_mfg_trgm on public.medicines using gin (manufacturer gin_trgm_ops);

-- ============================================================================
-- 3. STOCK AUDIT LOGS (Downloadable proof for Hospital Enterprise compliance)
-- ============================================================================
create table if not exists public.stock_audit_logs (
  id              uuid primary key default gen_random_uuid(),
  shop_id         uuid not null references public.shops(id) on delete cascade,
  action          text not null check (action in ('one_click_confirm', 'csv_import', 'manual_add', 'status_change', 'manual_delete', 'shop_created', 'shop_updated')),
  item_count      integer not null default 0,
  performed_by    text not null default 'Master Admin',
  summary         text not null default '',
  created_at      timestamptz not null default now()
);

create index if not exists idx_audit_logs_shop_created on public.stock_audit_logs (shop_id, created_at desc);

-- ============================================================================
-- 4. ONBOARDING REQUESTS (Leads submitted via public Landing Page form)
-- ============================================================================
create table if not exists public.onboarding_requests (
  id                uuid primary key default gen_random_uuid(),
  store_name        text not null,
  shop_type         text not null default 'retail' check (shop_type in ('retail', 'hospital')),
  template          text not null default 'emerald' check (template in ('emerald', 'navy', 'teal', 'saffron', 'indigo', 'minimal')),
  plan_tier         text not null default 'autosync' check (plan_tier in ('budget', 'starter', 'autosync', 'enterprise')),
  phone             text not null,
  email             text not null default '',
  form_20           text not null,
  form_21           text not null,
  owner_name        text not null,
  pharmacist_name   text not null,
  uppc_reg_no       text not null,
  address           text not null,
  city              text not null default 'Uttar Pradesh',
  consent_accepted  boolean not null default false,
  status            text not null default 'pending' check (status in ('pending', 'approved', 'archived')),
  generated_shop_id uuid references public.shops(id) on delete set null,
  created_at        timestamptz not null default now()
);

create index if not exists idx_onboarding_status on public.onboarding_requests (status, created_at desc);

-- ============================================================================
-- 5. AUTO-UPDATE updated_at TRIGGER
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_shops_updated_at on public.shops;
create trigger trg_shops_updated_at
  before update on public.shops
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_medicines_updated_at on public.medicines;
create trigger trg_medicines_updated_at
  before update on public.medicines
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS)
--    Public can READ only published shops & their medicines.
--    All mutations happen through Next.js API routes using SUPABASE_SERVICE_ROLE_KEY.
-- ============================================================================
alter table public.shops enable row level security;
alter table public.medicines enable row level security;
alter table public.stock_audit_logs enable row level security;
alter table public.onboarding_requests enable row level security;

drop policy if exists "Public can view published shops" on public.shops;
create policy "Public can view published shops"
  on public.shops for select
  using (is_published = true and subscription_status in ('active', 'grace'));

drop policy if exists "Public can view medicines of published shops" on public.medicines;
create policy "Public can view medicines of published shops"
  on public.medicines for select
  using (
    exists (
      select 1 from public.shops s
      where s.id = medicines.shop_id
        and s.is_published = true
        and s.subscription_status in ('active', 'grace')
    )
  );

-- Explicit role grants (ensures service_role always has full server access)
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select on public.shops, public.medicines to anon, authenticated;
grant insert on public.onboarding_requests to anon, authenticated;

-- Allow anonymous public onboarding form inserts (optional if using service role)
drop policy if exists "Public can submit onboarding requests" on public.onboarding_requests;
create policy "Public can submit onboarding requests"
  on public.onboarding_requests for insert
  with check (true);

-- ============================================================================
-- 7. STORAGE BUCKET FOR PHARMACIST PASSPORT PHOTOS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('pharmacist-photos', 'pharmacist-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read pharmacist photos" on storage.objects;
create policy "Public read pharmacist photos"
  on storage.objects for select
  using (bucket_id = 'pharmacist-photos');
