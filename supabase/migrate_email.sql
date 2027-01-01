-- ============================================================================
-- DawaUP — Email Migration (Run once in Supabase SQL Editor)
-- Adds client email column for EmailJS registration & approval emails.
-- ============================================================================

alter table public.shops
  add column if not exists email text not null default '';

alter table public.onboarding_requests
  add column if not exists email text not null default '';
