-- Run this quick migration ONCE in Supabase SQL Editor to enable all 6 color themes.
alter table public.shops drop constraint if exists shops_template_check;
alter table public.shops
  add constraint shops_template_check
  check (template in ('emerald', 'navy', 'teal', 'saffron', 'indigo', 'minimal'));

alter table public.onboarding_requests drop constraint if exists onboarding_requests_template_check;
alter table public.onboarding_requests
  add constraint onboarding_requests_template_check
  check (template in ('emerald', 'navy', 'teal', 'saffron', 'indigo', 'minimal'));
