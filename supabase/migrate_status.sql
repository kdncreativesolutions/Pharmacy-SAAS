-- Run this quick migration ONCE in Supabase SQL Editor to allow "-" for unrecognized Excel medicine statuses
alter table public.medicines drop constraint if exists medicines_status_check;
alter table public.medicines
  add constraint medicines_status_check
  check (status in ('Available', 'Low Stock', 'Out of Stock', '-'));
