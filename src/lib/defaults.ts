import type { MedicineStatus, PlanTier, PublicShop } from "./types";

export interface SeedMedicine {
  brand: string;
  generic_salt: string;
  manufacturer: string;
  ptr: number;
  ptc: number;
  mrp: number;
  status: MedicineStatus;
}

export function getDefaultMedicines(): SeedMedicine[] {
  return [
    {
      brand: "Dolo 650 Tablet",
      generic_salt: "Paracetamol 650mg",
      manufacturer: "Micro Labs",
      ptr: 22.4,
      ptc: 30.0,
      mrp: 33.76,
      status: "Available",
    },
    {
      brand: "Pan-D Capsule",
      generic_salt: "Pantoprazole 40mg + Domperidone 30mg",
      manufacturer: "Alkem Laboratories",
      ptr: 138.0,
      ptc: 185.0,
      mrp: 199.0,
      status: "Available",
    },
    {
      brand: "Augmentin 625 Duo",
      generic_salt: "Amoxicillin 500mg + Clavulanic Acid 125mg",
      manufacturer: "GSK Pharma",
      ptr: 158.5,
      ptc: 205.0,
      mrp: 223.17,
      status: "Available",
    },
    {
      brand: "Azithral 500 Tablet",
      generic_salt: "Azithromycin 500mg",
      manufacturer: "Alembic Pharma",
      ptr: 84.2,
      ptc: 112.0,
      mrp: 119.5,
      status: "Low Stock",
    },
    {
      brand: "Telma 40 Tablet",
      generic_salt: "Telmisartan 40mg",
      manufacturer: "Glenmark Pharma",
      ptr: 162.0,
      ptc: 215.0,
      mrp: 234.0,
      status: "Available",
    },
    {
      brand: "Monocef 1gm Injection",
      generic_salt: "Ceftriaxone 1000mg",
      manufacturer: "Aristo Pharma",
      ptr: 42.5,
      ptc: 64.0,
      mrp: 68.75,
      status: "Available",
    },
    {
      brand: "Shelcal 500 Tablet",
      generic_salt: "Calcium 500mg + Vitamin D3 250 IU",
      manufacturer: "Torrent Pharma",
      ptr: 96.0,
      ptc: 128.0,
      mrp: 138.5,
      status: "Available",
    },
    {
      brand: "Allegra 120 Tablet",
      generic_salt: "Fexofenadine 120mg",
      manufacturer: "Sanofi India",
      ptr: 152.0,
      ptc: 202.0,
      mrp: 216.8,
      status: "Out of Stock",
    },
    {
      brand: "Glycomet-GP 1 Tablet",
      generic_salt: "Glimepiride 1mg + Metformin 500mg",
      manufacturer: "USV Private Ltd",
      ptr: 98.4,
      ptc: 132.0,
      mrp: 142.0,
      status: "Available",
    },
    {
      brand: "Atorva 10 Tablet",
      generic_salt: "Atorvastatin 10mg",
      manufacturer: "Zydus Cadila",
      ptr: 48.0,
      ptc: 66.0,
      mrp: 72.4,
      status: "Available",
    },
    {
      brand: "Montair LC Tablet",
      generic_salt: "Montelukast 10mg + Levocetirizine 5mg",
      manufacturer: "Cipla Ltd",
      ptr: 154.0,
      ptc: 205.0,
      mrp: 221.0,
      status: "Low Stock",
    },
    {
      brand: "Polymyxin-B 500000 IU Inj",
      generic_salt: "Polymyxin B Sulphate 500,000 IU",
      manufacturer: "Bharat Serums",
      ptr: 78.5,
      ptc: 145.0,
      mrp: 1850.0,
      status: "Available",
    },
  ];
}

export const RESERVED_SLUGS = new Set([
  "www",
  "mail",
  "app",
  "dashboard",
  "support",
  "cdn",
  "static",
  "blog",
  "help",
  "status",
  "admin",
  "api",
  "portal",
  "s",
  "login",
  "logout",
  "uploads",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function slugify(text: string): string {
  const base = (text || "pharmacy")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 40);
  if (!base || RESERVED_SLUGS.has(base)) {
    return `${base || "pharmacy"}store`;
  }
  return base;
}

export function formatIndianDate(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const AGENCY_WHATSAPP_NUMBER =
  (process.env.NEXT_PUBLIC_AGENCY_WHATSAPP || "919427180139").replace(/\D/g, "");
export const AGENCY_WHATSAPP_DISPLAY = "+91 94271 80139";

export function buildAgencyWhatsAppUrl(customMessage?: string): string {
  const msg =
    customMessage ||
    "Namaste! I want to create my UP FSDA compliant pharmacy website and Counter QR code.";
  return `https://wa.me/${AGENCY_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export function getShopPublicUrl(
  slug: string,
  customDomain?: string | null,
  originOverride?: string | null
): string {
  if (customDomain && customDomain.trim()) {
    return `https://${customDomain.trim().replace(/^https?:\/\//, "")}`;
  }
  const cleanOrigin = (
    originOverride ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://dawaup.in"
  ).replace(/\/$/, "");
  const isLocalOrPreview =
    cleanOrigin.includes("localhost") ||
    cleanOrigin.includes("127.0.0.1") ||
    cleanOrigin.endsWith(".netlify.app") ||
    cleanOrigin.endsWith(".netlify.live") ||
    cleanOrigin.endsWith(".vercel.app");

  if (isLocalOrPreview) {
    return `${cleanOrigin}/${slug}`;
  }

  return getSubdomainDisplayUrl(slug);
}

export function getSubdomainDisplayUrl(slug: string): string {
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dawaup.in")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "")
    .toLowerCase();
  return `https://${slug}.${rootDomain}`;
}

export function buildWhatsAppDeliveryMessage(
  shop: PublicShop,
  liveUrl: string,
  portalUrl?: string
): string {
  const updated = formatIndianDate(shop.stock_last_updated);
  const portalBlock = portalUrl
    ? `\n\n🔐 Weekly Stock Update Link: ${portalUrl}\n(Use your assigned 6-digit PIN)`
    : "";
  return `Namaste ${shop.owner_name} ji,

Your UP FSDA Compliance Website for *${shop.name}* is live!

🌐 Live Link: ${liveUrl}
📄 Drug Licence: ${shop.form_20} / ${shop.form_21}
👨‍⚕️ Pharmacist: ${shop.pharmacist_name} (${shop.uppc_reg_no})
📅 Stock Updated: ${updated}${portalBlock}

Please display the printable Counter QR Code at your billing counter.`;
}

export const PLAN_META: Record<
  PlanTier,
  { label: string; price: string; renewal: string; badge: string }
> = {
  budget: {
    label: "Town Budget Starter",
    price: "₹1,499 / yr",
    renewal: "₹1,200 / yr",
    badge: "Small Town",
  },
  starter: {
    label: "Retail Starter",
    price: "₹2,999 / yr",
    renewal: "₹1,499 / yr",
    badge: "Tier 1",
  },
  autosync: {
    label: "Retail Auto-Sync",
    price: "₹5,999 / yr",
    renewal: "₹4,999 / yr",
    badge: "Most Popular",
  },
  enterprise: {
    label: "Hospital Enterprise",
    price: "₹14,999 / yr",
    renewal: "₹11,999 / yr",
    badge: "Tier 3",
  },
};

export type ShopDisplayStatus = "live" | "paused" | "pending";

/** Single source of truth for shop status across Admin, API, and Public portal. */
export function getShopDisplayStatus(
  shop: Pick<PublicShop, "is_published" | "subscription_status">
): ShopDisplayStatus {
  if (shop.subscription_status === "suspended") return "paused";
  if (!shop.is_published) return "pending";
  return "live";
}

/** Human-friendly badge label distinguishing Retail Starter vs Retail Auto-Sync vs Hospital. */
export function getShopTypeBadge(
  shop: Pick<PublicShop, "shop_type" | "plan_tier">
): { label: string; className: string } {
  if (shop.plan_tier === "enterprise") {
    return {
      label: "HOSPITAL",
      className: "bg-sky-100 text-sky-800 border border-sky-200",
    };
  }
  if (shop.plan_tier === "autosync") {
    return {
      label: "RETAIL • AUTO-SYNC",
      className: "bg-indigo-100 text-indigo-800 border border-indigo-200",
    };
  }
  if (shop.plan_tier === "starter" || shop.plan_tier === "budget") {
    return {
      label: "RETAIL • STARTER",
      className: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    };
  }
  return shop.shop_type === "hospital"
    ? {
        label: "HOSPITAL",
        className: "bg-sky-100 text-sky-800 border border-sky-200",
      }
    : {
        label: "RETAIL • STARTER",
        className: "bg-emerald-100 text-emerald-800 border border-emerald-200",
      };
}

export interface PlanFeatures {
  tierName: string;
  bilingualToggle: boolean;
  excelUpload: boolean;
  customDomain: boolean;
  fullPtrPtc: boolean;
  auditReadyLogs: boolean;
  managedWhatsAppUpload: boolean;
  qrKitLabel: string;
  turnaround: string;
}

/** Package-wise feature matrix (Tier 1 Starter, Tier 2 Auto-Sync, Tier 3 Hospital Enterprise). */
export function getPlanFeatures(planTier: PlanTier): PlanFeatures {
  if (planTier === "enterprise") {
    return {
      tierName: "Hospital Enterprise",
      bilingualToggle: true,
      excelUpload: true,
      customDomain: true,
      fullPtrPtc: true,
      auditReadyLogs: true,
      managedWhatsAppUpload: true,
      qrKitLabel: "Multi-counter kit (OPD, IPD, Emergency)",
      turnaround: "48–72 hours",
    };
  }
  if (planTier === "autosync") {
    return {
      tierName: "Retail Auto-Sync",
      bilingualToggle: true,
      excelUpload: true,
      customDomain: true,
      fullPtrPtc: false,
      auditReadyLogs: false,
      managedWhatsAppUpload: true,
      qrKitLabel: "1 printed acrylic tabletop standee + PDF kit",
      turnaround: "Within 24 hours",
    };
  }
  return {
    tierName: "Retail Starter",
    bilingualToggle: false,
    excelUpload: false,
    customDomain: false,
    fullPtrPtc: false,
    auditReadyLogs: false,
    managedWhatsAppUpload: false,
    qrKitLabel: "Printable high-res PDF (A4 poster + sticker)",
    turnaround: "Same day (under 4 hours)",
  };
}

export function daysUntilRenewal(renewalDate: string): number {
  const target = new Date(renewalDate);
  const now = new Date();
  target.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
