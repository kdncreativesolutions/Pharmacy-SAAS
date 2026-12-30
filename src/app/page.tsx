import Link from "next/link";
import { headers } from "next/headers";
import {
  Building2,
  Check,
  ChevronDown,
  Eye,
  FileText,
  Languages,
  QrCode,
  Search,
  UserCheck,
} from "lucide-react";
import { LandingHeader } from "@/components/LandingHeader";
import { OnboardingForm } from "@/components/OnboardingForm";
import { ShopPortalView } from "@/components/ShopPortalView";
import { getShopByCustomDomain, listMedicines } from "@/lib/db";
import { getShopPublicUrl, getSubdomainDisplayUrl } from "@/lib/defaults";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Custom Domain Support (Tier 3 / Hospital: e.g. sharmamedical.in -> points to this server)
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "")
    .split(":")[0]
    .toLowerCase();
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "medverify.in").toLowerCase();
  const isCustomHost =
    Boolean(host) &&
    host !== "localhost" &&
    host !== "127.0.0.1" &&
    host !== rootDomain &&
    host !== `www.${rootDomain}` &&
    !host.endsWith(`.${rootDomain}`) &&
    !host.endsWith(".vercel.app") &&
    !host.endsWith(".netlify.app") &&
    !host.endsWith(".netlify.live");

  if (isCustomHost) {
    try {
      const customShop = await getShopByCustomDomain(host);
      if (customShop) {
        const medicines = await listMedicines(customShop.id, { limit: 2000 });
        return (
          <ShopPortalView
            shop={customShop}
            initialMedicines={medicines}
            liveUrl={getShopPublicUrl(customShop.slug, customShop.custom_domain)}
            subdomainUrl={getSubdomainDisplayUrl(customShop.slug)}
            showControlBar={false}
          />
        );
      }
    } catch (err) {
      console.error("Custom domain lookup failed:", err);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <LandingHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-emerald-50/80 via-white to-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/90 text-emerald-900 text-xs font-semibold border border-emerald-200 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              UP FSDA Directive • Circular FSDA/OC/2026-27/3208
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
              UP FSDA Mandatory Pharmacy Website —{" "}
              <span className="text-emerald-700">Live in 4 Hours</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Dynamic multi-tenant public disclosure platform for Uttar Pradesh
              retail medical stores and hospital pharmacies. Powered by{" "}
              <strong>Next.js + Supabase PostgreSQL</strong> with automatic
              slug/subdomain routing, real Counter QR codes, and weekly stock
              updates.
            </p>

            {/* Trust Badges */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {[
                "No Online Selling (100% Disclosure)",
                "Hindi + English Toggle",
                "Weekly Stock Ready (CSV / WhatsApp)",
                "Real Scannable Counter QR",
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm"
                >
                  <Check className="w-4 h-4 text-emerald-600" />
                  {item}
                </span>
              ))}
            </div>

            {/* Hero CTAs */}
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/shree-ganesh-medical"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm sm:text-base shadow-md hover:shadow-lg transition flex items-center justify-center gap-2"
              >
                <Eye className="w-5 h-5" />
                Open Live Retail Demo
              </Link>
              <Link
                href="/arogya-hospital-pharmacy"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm sm:text-base shadow-md transition flex items-center justify-center gap-2"
              >
                <Building2 className="w-5 h-5" />
                Hospital PTR/PTC Demo
              </Link>
              <a
                href="#onboarding-form-section"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm sm:text-base border border-slate-300 shadow-sm transition flex items-center justify-center gap-2"
              >
                Submit Shop Details
                <ChevronDown className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* 6-Card Feature Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Everything Required Under UP FSDA Rules
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600">
              Built specifically for mobile QR scanning at medical store and
              hospital billing counters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: FileText,
                title: "Drug Licence Form 20/21 Display",
                desc: "Clean, selectable plain-text display of Form 20 & Form 21 licence numbers, licence holder name, and licensed premises address.",
              },
              {
                icon: UserCheck,
                title: "Registered Pharmacist Photo & UPPC ID",
                desc: "Dedicated pharmacist verification card featuring passport photo, qualification (B.Pharm / D.Pharm), and UPPC registration number.",
              },
              {
                icon: Search,
                title: "Fast Searchable Medicine Stock (No PDFs)",
                desc: "Instant DB-backed search by brand name, generic salt, or manufacturer with Available / Low Stock / Out of Stock badges and weekly date stamp.",
              },
              {
                icon: QrCode,
                title: "Printable Real Counter QR Standee",
                desc: "Dynamically generated bilingual A4 / tabletop scannable QR code poster with PNG download ready for your billing counter.",
              },
              {
                icon: Languages,
                title: "Hindi & English Toggle",
                desc: "One-tap language switcher so every patient across Uttar Pradesh can easily verify store credentials and medicine availability.",
              },
              {
                icon: Building2,
                title: "Hospital PTR & PTC Disclosure Mode",
                desc: "Dedicated hospital pharmacy view disclosing Manufacturer, Brand, Generic Salt, PTR (Purchase Rate), PTC (Patient Rate), MRP, and audit logs.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-300 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3-Step Workflow */}
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                How One Server Powers Hundreds of Pharmacies
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Zero coding per shop — dynamic routing serves every pharmacy from
                one master template and database.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-700 text-white font-bold text-sm mb-4">
                  1
                </span>
                <h3 className="font-bold text-slate-900 text-base">
                  Fill Form or Forward on WhatsApp
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Submit Drug Licence (Form 20/21), pharmacist photo, and store
                  details below — saved straight to PostgreSQL.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-700 text-white font-bold text-sm mb-4">
                  2
                </span>
                <h3 className="font-bold text-slate-900 text-base">
                  Dynamic Slug &amp; QR Ready Instantly
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Your shop goes live at{" "}
                  <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">
                    /your-shop-name
                  </code>{" "}
                  (and{" "}
                  <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">
                    shop.yourdomain.in
                  </code>
                  ) with a printable Counter QR standee.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-700 text-white font-bold text-sm mb-4">
                  3
                </span>
                <h3 className="font-bold text-slate-900 text-base">
                  Weekly 2-Minute Stock Refresh
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Import Marg / Vyapar / Tally CSVs in Master Admin, or let shop
                  owners tap the 1-click PIN portal to refresh today&apos;s stamp.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Tier Pricing Cards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Transparent Annual Plans
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              All-inclusive yearly packages. No hidden charges or billing
              software lock-in.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Tier 1 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tier 1 • Basic Compliance
                </div>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  Retail Starter
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    ₹2,999
                  </span>
                  <span className="text-sm text-slate-500 font-medium">
                    / year
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Renewal: ₹1,499/year from Year 2
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> Branded
                    subdomain/path + SSL
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> Form
                    20/21 licence &amp; pharmacist card
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> PIN
                    portal + 1-click weekly stock confirm
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span>{" "}
                    Printable A4 Counter QR PDF/PNG
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span>{" "}
                    Same-day go-live (under 4 hrs)
                  </li>
                </ul>
              </div>
              <a
                href="#onboarding-form-section"
                className="mt-8 block w-full text-center py-3 rounded-xl border border-emerald-700 text-emerald-700 hover:bg-emerald-50 font-semibold text-sm transition"
              >
                Choose Retail Starter
              </a>
            </div>

            {/* Tier 2 */}
            <div className="bg-white rounded-2xl border-2 border-emerald-600 p-6 sm:p-8 flex flex-col justify-between shadow-lg relative">
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-emerald-700 text-white text-xs font-bold tracking-wide uppercase shadow">
                Most Popular
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Tier 2 • Weekly Automation
                </div>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  Retail Auto-Sync
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    ₹5,999
                  </span>
                  <span className="text-sm text-slate-500 font-medium">
                    / year
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Renewal: ₹4,999/year • Includes own .in domain
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span>{" "}
                    Dedicated{" "}
                    <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">
                      .in
                    </code>{" "}
                    domain in store&apos;s name
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> Hindi +
                    English bilingual toggle
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> Marg /
                    Vyapar / Tally CSV stock parser
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> Managed
                    WhatsApp fallback upload
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> 1
                    Printed Acrylic Counter QR Standee
                  </li>
                </ul>
              </div>
              <a
                href="#onboarding-form-section"
                className="mt-8 block w-full text-center py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm shadow transition"
              >
                Choose Retail Auto-Sync
              </a>
            </div>

            {/* Tier 3 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tier 3 • Full PTR / PTC Suite
                </div>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  Hospital Enterprise
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    ₹14,999
                  </span>
                  <span className="text-sm text-slate-500 font-medium">
                    / year
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Renewal: ₹11,999/year • For Hospitals &amp; Nursing Homes
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span>{" "}
                    Mandatory Manufacturer, Brand &amp; Generic Salt
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> Public
                    PTR (Purchase) &amp; PTC (Patient) rates
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span> CSV/HMS
                    sync + downloadable audit logs
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span>{" "}
                    Multi-counter QR kit (OPD, IPD, Emergency)
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-emerald-600 font-bold">✓</span>{" "}
                    Dedicated priority compliance support
                  </li>
                </ul>
              </div>
              <a
                href="#onboarding-form-section"
                className="mt-8 block w-full text-center py-3 rounded-xl border border-slate-800 text-slate-900 hover:bg-slate-100 font-semibold text-sm transition"
              >
                Choose Hospital Enterprise
              </a>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm text-emerald-900">
            <span>
              <strong>Small Town Budget Starter (₹1,499/year):</strong> Shared
              path URL, Hindi/English licence &amp; pharmacist page, printable QR
              PDF, and weekly confirmation for single-counter shops.
            </span>
            <span className="font-semibold shrink-0 text-emerald-700">
              15-Day Renewal Grace Period Included
            </span>
          </div>
        </section>

        {/* Live Onboarding Form */}
        <section
          id="onboarding-form-section"
          className="bg-slate-900 py-14 sm:py-16"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <OnboardingForm />
          </div>
        </section>
      </main>

      {/* Compliance Disclaimer Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl mx-auto leading-relaxed">
            <strong>Compliance Notice:</strong> MedVerify UP provides technical
            website publishing and counter QR tools for public disclosure under
            UP FSDA guidelines (Circular FSDA/OC/2026-27/3208). Generated
            websites are strictly <strong>public information portals</strong>{" "}
            and do not support e-commerce, online ordering, or home delivery of
            prescription medicines. Licence holders remain responsible for data
            accuracy and district-specific Drug Inspector verification.
          </p>
          <p className="mt-3 text-xs text-slate-400">
            © 2026 MedVerify UP • Built for Uttar Pradesh Pharmacies &amp;
            Hospitals
          </p>
        </div>
      </footer>
    </div>
  );
}
