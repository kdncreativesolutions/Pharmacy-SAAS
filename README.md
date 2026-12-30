# MedVerify UP — Dynamic FSDA Pharmacy Compliance SaaS

Multi-tenant public disclosure platform for Uttar Pradesh retail medical stores and hospital pharmacies (Circular `FSDA/OC/2026-27/3208`).

Built with **Next.js (App Router) + Supabase (PostgreSQL + Storage) + Vercel** — with automatic **Local Demo Mode** (`data/local-db.json`) so you can run and test everything right away even before setting up Supabase.

---

## Features

- **Sales Landing Page (`/`)**: UP FSDA messaging, 6 feature cards, 3-step dynamic workflow, 3-tier annual pricing + ₹1,499/yr Small Town Budget Starter, and a live onboarding form that immediately creates a shop page & real QR code.
- **Dynamic Public Shop Portal (`/[slug]` & wildcard subdomain `slug.yourdomain.in`)**:
  - Switchable templates: *Medical Emerald*, *Hospital Navy*, *Minimal 4G Fast*
  - Retail vs. Hospital (*Manufacturer, PTR, PTC, MRP*) disclosure modes
  - English / हिन्दी toggle
  - Instant search & status filters (no PDF stock lists, no e-commerce buttons)
  - Real scannable **Counter QR Standee** modal (print A4 or download PNG)
- **Master Admin Panel (`/admin`)**:
  - Protected login (`ADMIN_PASSWORD`, default `admin123`)
  - Multi-shop CRUD, onboarding leads queue, renewal & 15-day grace period tracker
  - Pharmacist passport photo upload (Supabase Storage or `public/uploads/`)
  - **1-Click Weekly Stock Confirmation** (updates date stamp + writes audit log)
  - Smart **Marg ERP / Vyapar / Tally CSV Importer** (Replace or Append)
  - Inline stock manager + click-to-cycle status badges
  - Downloadable **Compliance Audit Log CSV** (for Hospital Enterprise tier)
  - Copyable WhatsApp delivery message builder
- **Store Owner PIN Portal (`/portal/[slug]`)**:
  - 4-digit PIN login (demo PIN: `1234`)
  - Fast mobile ON/OFF stock toggles & `"Confirm Stock (Today)"` button

---

## 1. Run Locally (Instant Zero-Setup Mode)

```bash
npm install
npm run dev
```

Open:
- Landing Page: `http://localhost:3000/`
- Retail Demo: `http://localhost:3000/shree-ganesh-medical`
- Hospital PTR/PTC Demo: `http://localhost:3000/arogya-hospital-pharmacy`
- Owner PIN Portal: `http://localhost:3000/portal/shree-ganesh-medical` *(PIN: `1234`)*
- Master Admin: `http://localhost:3000/admin` *(Password: `admin123`)*

---

## 2. Connect Supabase (Production PostgreSQL + Photo Storage)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run:
   - [`supabase/schema.sql`](./supabase/schema.sql) (tables, search indexes, RLS policies, `pharmacist-photos` bucket)
   - [`supabase/seed.sql`](./supabase/seed.sql) *(optional — adds the 2 demo pharmacies)*
3. Copy `.env.example` → `.env.local` and fill:
   ```env
   NEXT_PUBLIC_APP_URL=https://yourdomain.in
   NEXT_PUBLIC_ROOT_DOMAIN=yourdomain.in
   ADMIN_PASSWORD=your-strong-password
   AUTH_SECRET=your-long-random-secret
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
   SUPABASE_SERVICE_ROLE_KEY=xxxx
   ```
4. Restart `npm run dev` — `/admin` automatically switches from **Local Demo Mode** to **Supabase PostgreSQL Connected**.

---

## 3. Deploy to Vercel (₹0 Start)

1. Push this repo to GitHub and import it into Vercel.
2. Add the environment variables from step 2.
3. Add your `.in` domain (e.g. `medverify.in`), optionally a wildcard domain `*.medverify.in`, and any Tier 3 client custom domains (e.g. `sharmamedical.in`). All 3 routing modes work automatically:
   - Sub-path: `medverify.in/sharma-medical` (`src/app/[slug]/page.tsx`)
   - Subdomain: `sharma-medical.medverify.in` (`src/middleware.ts`)
   - Custom domain: `sharmamedical.in` (`src/app/page.tsx` via `custom_domain`)
