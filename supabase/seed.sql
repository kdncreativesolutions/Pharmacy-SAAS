-- ============================================================================
-- MedVerify UP — Optional Sample Seed Data for Supabase
-- Run AFTER supabase/schema.sql in your Supabase SQL Editor.
-- Default demo portal PINs are hashed in SHA-256 ("1234" = 03ac6742...)
-- ============================================================================

with s1 as (
  insert into public.shops (
    slug, name, city, district, shop_type, template, plan_tier,
    form_20, form_21, owner_name, address, phone, timings,
    pharmacist_name, pharmacist_qual, uppc_reg_no, portal_pin_hash
  ) values (
    'shree-ganesh-medical',
    'Shree Ganesh Medical Store',
    'Lucknow',
    'Lucknow',
    'retail',
    'emerald',
    'autosync',
    'UP32/20/2024/019482',
    'UP32/21/2024/019483',
    'Ramesh Chandra Gupta',
    'Shop No. 14, Kapoorthala Crossing, Aliganj, Lucknow, Uttar Pradesh - 226024',
    '+91 98390 45120',
    '8:30 AM – 10:30 PM (Open Daily)',
    'Anurag Mishra',
    'B.Pharm',
    'UPPC-74821',
    '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'
  )
  on conflict (slug) do nothing
  returning id
),
s2 as (
  insert into public.shops (
    slug, name, city, district, shop_type, template, plan_tier,
    form_20, form_21, owner_name, address, phone, timings,
    pharmacist_name, pharmacist_qual, uppc_reg_no, portal_pin_hash
  ) values (
    'arogya-hospital-pharmacy',
    'Arogya Hospital Pharmacy',
    'Kanpur',
    'Kanpur Nagar',
    'hospital',
    'navy',
    'enterprise',
    'UP78/20/2025/008310',
    'UP78/21/2025/008311',
    'Dr. Vivek Awasthi (Arogya Healthcare Pvt. Ltd.)',
    'Ground Floor, Arogya Multispeciality Hospital, Swaroop Nagar, Kanpur, UP - 208002',
    '+91 94150 77219',
    '24 x 7 Emergency & IPD Pharmacy',
    'Priya Srivastava',
    'M.Pharm',
    'UPPC-91204',
    '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'
  )
  on conflict (slug) do nothing
  returning id
),
default_meds (brand, generic_salt, manufacturer, ptr, ptc, mrp, status) as (
  values
    ('Dolo 650 Tablet', 'Paracetamol 650mg', 'Micro Labs', 22.40, 30.00, 33.76, 'Available'),
    ('Pan-D Capsule', 'Pantoprazole 40mg + Domperidone 30mg', 'Alkem Laboratories', 138.00, 185.00, 199.00, 'Available'),
    ('Augmentin 625 Duo', 'Amoxicillin 500mg + Clavulanic Acid 125mg', 'GSK Pharma', 158.50, 205.00, 223.17, 'Available'),
    ('Azithral 500 Tablet', 'Azithromycin 500mg', 'Alembic Pharma', 84.20, 112.00, 119.50, 'Low Stock'),
    ('Telma 40 Tablet', 'Telmisartan 40mg', 'Glenmark Pharma', 162.00, 215.00, 234.00, 'Available'),
    ('Monocef 1gm Injection', 'Ceftriaxone 1000mg', 'Aristo Pharma', 42.50, 64.00, 68.75, 'Available'),
    ('Shelcal 500 Tablet', 'Calcium 500mg + Vitamin D3 250 IU', 'Torrent Pharma', 96.00, 128.00, 138.50, 'Available'),
    ('Allegra 120 Tablet', 'Fexofenadine 120mg', 'Sanofi India', 152.00, 202.00, 216.80, 'Out of Stock'),
    ('Glycomet-GP 1 Tablet', 'Glimepiride 1mg + Metformin 500mg', 'USV Private Ltd', 98.40, 132.00, 142.00, 'Available'),
    ('Atorva 10 Tablet', 'Atorvastatin 10mg', 'Zydus Cadila', 48.00, 66.00, 72.40, 'Available'),
    ('Montair LC Tablet', 'Montelukast 10mg + Levocetirizine 5mg', 'Cipla Ltd', 154.00, 205.00, 221.00, 'Low Stock'),
    ('Polymyxin-B 500000 IU Inj', 'Polymyxin B Sulphate 500,000 IU', 'Bharat Serums', 78.50, 145.00, 1850.00, 'Available')
)
insert into public.medicines (shop_id, brand, generic_salt, manufacturer, ptr, ptc, mrp, status)
select s.id, m.brand, m.generic_salt, m.manufacturer, m.ptr, m.ptc, m.mrp, m.status
from (select id from s1 union all select id from s2) s
cross join default_meds m;
