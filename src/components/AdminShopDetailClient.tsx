"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  MessageCircle,
  Palette,
  PauseCircle,
  Pill,
  PlayCircle,
  QrCode,
  Trash2,
  Upload,
} from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";
import {
  buildWhatsAppDeliveryMessage,
  daysUntilRenewal,
  formatIndianDate,
  getPlanFeatures,
  getShopDisplayStatus,
} from "@/lib/defaults";
import { getShopTheme, THEME_LIST } from "@/lib/themes";
import type {
  Medicine,
  MedicineStatus,
  PlanTier,
  PublicShop,
  ShopTemplate,
  ShopType,
  StockAuditLog,
  SubscriptionStatus,
} from "@/lib/types";
import { AdminShell } from "./AdminShell";
import { QrPosterModal } from "./QrPosterModal";
import { TablePagination } from "./TablePagination";

interface AdminShopDetailClientProps {
  initialShop: PublicShop;
  initialMedicines: Medicine[];
  initialAuditLogs: StockAuditLog[];
  pendingLeadsCount: number;
  backend: "supabase" | "local";
  appBaseUrl: string;
  rootDomain: string;
}

type ShopTab = "overview" | "design" | "stock" | "audit";

function dateFromTodayMonths(months: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setMonth(d.getMonth() + months);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isShopPaused(s: PublicShop): boolean {
  return getShopDisplayStatus(s) === "paused";
}

function isShopPending(s: PublicShop): boolean {
  return getShopDisplayStatus(s) === "pending";
}

function buildOwnerRenewalWhatsApp(shop: PublicShop, days: number): string {
  const digits = shop.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const dueText =
    days < 0
      ? `expired ${Math.abs(days)} days ago`
      : days === 0
        ? "expires today"
        : `expires in ${days} days`;
  const msg = `Namaste ${shop.owner_name} ji,\n\nGentle reminder: your UP FSDA compliance website for *${shop.name}* ${dueText} (${formatIndianDate(shop.renewal_date)}).\n\nPlease renew your annual subscription to keep your website live.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

function statusSelectStyle(status: MedicineStatus): string {
  if (status === "Available") {
    return "bg-emerald-50 text-emerald-800 border-emerald-300";
  }
  if (status === "Low Stock") {
    return "bg-amber-50 text-amber-800 border-amber-300";
  }
  if (status === "Out of Stock") {
    return "bg-rose-50 text-rose-800 border-rose-300";
  }
  return "bg-slate-100 text-slate-600 border-slate-300";
}

export function AdminShopDetailClient({
  initialShop,
  initialMedicines,
  initialAuditLogs,
  pendingLeadsCount,
  backend,
  appBaseUrl,
  rootDomain,
}: AdminShopDetailClientProps) {
  const router = useRouter();
  const [shop, setShop] = useState<PublicShop>(initialShop);

  useEffect(() => {
    setShop(initialShop);
    setEd((prev) => ({
      ...prev,
      shop_type: initialShop.shop_type as ShopType,
      plan_tier: initialShop.plan_tier as PlanTier,
      subscription_status: initialShop.subscription_status as SubscriptionStatus,
      is_published: initialShop.is_published,
      renewal_date: initialShop.renewal_date,
      template: initialShop.template as ShopTemplate,
    }));
  }, [initialShop]);
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [auditLogs, setAuditLogs] = useState<StockAuditLog[]>(initialAuditLogs);
  const [auditLoading, setAuditLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<ShopTab>("overview");
  const [stockSearch, setStockSearch] = useState("");
  const [medPage, setMedPage] = useState(1);
  const [medPageSize, setMedPageSize] = useState(10);
  const [qrOpen, setQrOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  const [ed, setEd] = useState({
    name: initialShop.name,
    city: initialShop.city,
    shop_type: initialShop.shop_type as ShopType,
    template: initialShop.template as ShopTemplate,
    plan_tier: initialShop.plan_tier as PlanTier,
    custom_domain: initialShop.custom_domain || "",
    phone: initialShop.phone,
    email: initialShop.email || "",
    form_20: initialShop.form_20,
    form_21: initialShop.form_21,
    owner_name: initialShop.owner_name,
    timings: initialShop.timings,
    address: initialShop.address,
    pharmacist_name: initialShop.pharmacist_name,
    pharmacist_qual: initialShop.pharmacist_qual,
    uppc_reg_no: initialShop.uppc_reg_no,
    portal_pin: "",
    subscription_status: initialShop.subscription_status as SubscriptionStatus,
    renewal_date: initialShop.renewal_date,
    is_published: initialShop.is_published,
  });

  const [stockFile, setStockFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [csvMode, setCsvMode] = useState<"merge" | "append" | "replace">("merge");

  const [newMed, setNewMed] = useState({
    brand: "",
    generic_salt: "",
    manufacturer: "",
    ptr: "",
    ptc: "",
    mrp: "",
    status: "Available" as MedicineStatus,
  });

  function showToast(msg: string, kind: "ok" | "err" = "ok") {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 4000);
  }

  async function refreshDetails() {
    const [mRes, lRes] = await Promise.all([
      adminFetch(`/api/shops/${shop.slug}/medicines`),
      adminFetch(`/api/shops/${shop.slug}/audit-logs`),
    ]);
    if (mRes.ok) {
      const md = await mRes.json();
      setMedicines(md.medicines || []);
    }
    if (lRes.ok) {
      const ld = await lRes.json();
      setAuditLogs(ld.logs || []);
    }
  }

  const filteredMedicines = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter(
      (m) =>
        m.brand.toLowerCase().includes(q) ||
        m.generic_salt.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q)
    );
  }, [medicines, stockSearch]);

  const totalMedPages = Math.max(1, Math.ceil(filteredMedicines.length / medPageSize));
  const safeMedPage = Math.min(medPage, totalMedPages);
  const paginatedMedicines = useMemo(
    () =>
      filteredMedicines.slice(
        (safeMedPage - 1) * medPageSize,
        safeMedPage * medPageSize
      ),
    [filteredMedicines, safeMedPage, medPageSize]
  );

  const resolvedOrigin = useMemo(() => {
    if (typeof window !== "undefined") return window.location.origin;
    return appBaseUrl.replace(/\/$/, "");
  }, [appBaseUrl]);

  const subdomainUrl = `https://${shop.slug}.${rootDomain}`;
  const isLocalOrPreviewOrigin =
    resolvedOrigin.includes("localhost") ||
    resolvedOrigin.includes("127.0.0.1") ||
    resolvedOrigin.endsWith(".netlify.app") ||
    resolvedOrigin.endsWith(".netlify.live") ||
    resolvedOrigin.endsWith(".vercel.app");
  const liveUrl = shop.custom_domain
    ? `https://${shop.custom_domain.replace(/^https?:\/\//, "")}`
    : isLocalOrPreviewOrigin
      ? `${resolvedOrigin}/${shop.slug}`
      : subdomainUrl;
  const theme = getShopTheme(shop.template);
  const features = getPlanFeatures(shop.plan_tier);
  const paused = isShopPaused(shop);
  const pending = isShopPending(shop);

  async function handleSaveDetails(overridePatch?: Partial<typeof ed>) {
    setSaving(true);
    try {
      const source = overridePatch ? { ...ed, ...overridePatch } : ed;
      const payload: Record<string, unknown> = {
        ...source,
        custom_domain: source.custom_domain.trim() || null,
      };
      if (!source.portal_pin.trim()) {
        delete payload.portal_pin;
      } else if (!/^\d{6}$/.test(source.portal_pin.trim())) {
        showToast("Owner PIN must be exactly 6 numeric digits.", "err");
        setSaving(false);
        return;
      }

      const res = await adminFetch(`/api/shops/${shop.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) return;
      const data = await res.json();
      if (!res.ok) {
        const msg = String(data.error || "Save failed.");
        if (msg.includes("shops_template_check")) {
          showToast(
            "Run supabase/migrate_themes.sql in Supabase SQL Editor to enable this color theme.",
            "err"
          );
        } else {
          showToast(msg, "err");
        }
        return;
      }
      setShop(data.shop);
      setEd((prev) => ({
        ...prev,
        ...(overridePatch || {}),
        subscription_status: data.shop.subscription_status as SubscriptionStatus,
        is_published: data.shop.is_published,
        renewal_date: data.shop.renewal_date,
        template: data.shop.template as ShopTemplate,
        portal_pin: "",
      }));
      showToast(
        overridePatch?.template
          ? `Theme switched to ${getShopTheme(overridePatch.template).name}!`
          : "Store details saved!"
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePause() {
    const nextPatch = paused
      ? { is_published: true, subscription_status: "active" as SubscriptionStatus }
      : { is_published: false, subscription_status: "suspended" as SubscriptionStatus };

    if (
      !window.confirm(
        paused
          ? `Resume live website for "${shop.name}"?`
          : `Pause website for "${shop.name}"? Visitors will see the Renewal / Contact Support page.`
      )
    ) {
      return;
    }

    await handleSaveDetails(nextPatch);
  }

  async function handleDeleteShop() {
    if (
      !window.confirm(
        `Permanently DELETE "${shop.name}" and all its medicines & logs?`
      )
    ) {
      return;
    }
    const res = await adminFetch(`/api/shops/${shop.slug}`, { method: "DELETE" });
    if (res.status === 401) return;
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      showToast(d.error || "Delete failed.", "err");
      return;
    }
    router.push("/admin/shops");
    router.refresh();
  }

  async function handleConfirmToday() {
    const res = await adminFetch(`/api/shops/${shop.slug}/confirm`, {
      method: "POST",
    });
    if (res.status === 401) return;
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Confirmation failed.", "err");
      return;
    }
    setShop((prev) => ({ ...prev, stock_last_updated: data.stock_last_updated }));
    showToast(`Weekly stock confirmed for ${shop.name}!`);
    router.refresh();
  }

  async function handleSetDuration(months: number) {
    const newDate = dateFromTodayMonths(months);
    await handleSaveDetails({
      renewal_date: newDate,
      subscription_status: "active",
      is_published: true,
    });
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await adminFetch(`/api/shops/${shop.slug}/photo`, {
      method: "POST",
      body: fd,
    });
    if (res.status === 401) return;
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Photo upload failed.", "err");
      return;
    }
    setShop((prev) => ({ ...prev, pharmacist_photo_url: data.url }));
    showToast("Pharmacist photo updated!");
  }

  async function handleImportSpreadsheet() {
    if (!stockFile && !csvText.trim()) {
      showToast("Select an Excel/CSV file or paste CSV rows first.", "err");
      return;
    }
    setSaving(true);
    try {
      let res: Response;
      if (stockFile) {
        const fd = new FormData();
        fd.append("file", stockFile);
        fd.append("mode", csvMode);
        res = await adminFetch(`/api/shops/${shop.slug}/import-csv`, {
          method: "POST",
          body: fd,
        });
      } else {
        res = await adminFetch(`/api/shops/${shop.slug}/import-csv`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csv: csvText, mode: csvMode }),
        });
      }
      if (res.status === 401) return;
      const data = await res.json();
      if (!res.ok) {
        const msg = String(data.error || "Import failed.");
        if (msg.includes("medicines_status_check")) {
          showToast(
            "Run supabase/migrate_status.sql in Supabase SQL Editor to allow '-' medicine status.",
            "err"
          );
        } else {
          showToast(msg, "err");
        }
        return;
      }
      setStockFile(null);
      setCsvText("");
      setShop((prev) => ({ ...prev, stock_last_updated: data.stock_last_updated }));
      await refreshDetails();
      if (data.mode === "merge") {
        showToast(
          `Updated ${data.updated ?? 0} existing • Added ${data.added ?? 0} new (${data.detectedFormat})!`
        );
      } else {
        showToast(`Imported ${data.imported} medicines (${data.detectedFormat})!`);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddMedicine() {
    if (!newMed.brand.trim()) {
      showToast("Please enter a Brand Name.", "err");
      return;
    }
    const res = await adminFetch(`/api/shops/${shop.slug}/medicines`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brand: newMed.brand,
        generic_salt: newMed.generic_salt || "-",
        manufacturer: newMed.manufacturer || "-",
        ptr: parseFloat(newMed.ptr) || 0,
        ptc: parseFloat(newMed.ptc) || 0,
        mrp: parseFloat(newMed.mrp) || 0,
        status: newMed.status,
      }),
    });
    if (res.status === 401) return;
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to add medicine.", "err");
      return;
    }
    setMedicines((prev) => [data.medicine, ...prev]);
    setNewMed({
      brand: "",
      generic_salt: "",
      manufacturer: "",
      ptr: "",
      ptc: "",
      mrp: "",
      status: "Available",
    });
    showToast("Medicine added!");
  }

  async function handleChangeMedStatus(med: Medicine, status: MedicineStatus) {
    // Optimistic update: instant dropdown response
    const prevStatus = med.status;
    setMedicines((prev) =>
      prev.map((m) => (m.id === med.id ? { ...m, status } : m))
    );

    const res = await adminFetch(
      `/api/shops/${shop.slug}/medicines/${med.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    if (res.status === 401) return;
    if (!res.ok) {
      // Revert if server failed
      setMedicines((prev) =>
        prev.map((m) => (m.id === med.id ? { ...m, status: prevStatus } : m))
      );
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Failed to update status.", "err");
      return;
    }
    showToast(`${med.brand} → ${status}`);
  }

  async function handleDeleteMed(med: Medicine) {
    // Optimistic remove: instant 0ms UI feedback
    const snapshot = medicines;
    setMedicines((prev) => prev.filter((m) => m.id !== med.id));

    const res = await adminFetch(
      `/api/shops/${shop.slug}/medicines/${med.id}`,
      { method: "DELETE" }
    );
    if (res.status === 401) return;
    if (!res.ok) {
      setMedicines(snapshot);
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Failed to delete medicine.", "err");
      return;
    }
    showToast(`Deleted "${med.brand}".`);
  }

  async function copyDeliveryMsg() {
    const portalUrl = `${resolvedOrigin}/portal/${shop.slug}`;
    const msg = buildWhatsAppDeliveryMessage(shop, liveUrl, portalUrl);
    await navigator.clipboard.writeText(msg);
    showToast("WhatsApp delivery message copied!");
  }

  return (
    <AdminShell
      backend={backend}
      pendingLeadsCount={pendingLeadsCount}
      pageTitle={shop.name}
      pageSubtitle={`${liveUrl.replace(/^https?:\/\//, "")} • ${theme.name}`}
      backHref="/admin/shops"
      backLabel="All Shops"
    >
      <div className="space-y-5">
        {/* Single Shop Action Card & Sub-Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-sm shrink-0 font-extrabold text-lg"
                style={{ backgroundColor: theme.swatchPrimary }}
              >
                {shop.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#0A2240] truncate">
                    {shop.name}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      paused
                        ? "bg-rose-100 text-rose-800"
                        : pending
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {paused ? "PAUSED" : pending ? "PENDING APPROVAL" : "LIVE"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {shop.city} • {shop.shop_type.toUpperCase()} • Updated{" "}
                  {formatIndianDate(shop.stock_last_updated)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleTogglePause()}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  paused
                    ? "bg-blue-600 hover:bg-blue-700 text-white"
                    : "bg-amber-100 hover:bg-amber-200 text-amber-900"
                }`}
              >
                {paused ? (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    Resume Website
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" />
                    Pause Website
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmToday()}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm Today
              </button>
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-[#0A2240] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                Open
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => void handleDeleteShop()}
                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-bold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>

          <div className="px-4 bg-slate-50 flex items-center gap-1 overflow-x-auto">
            {(
              [
                ["overview", "Overview & QR", LayoutDashboard],
                ["design", "Store & Color Theme", Palette],
                ["stock", `Medicines (${medicines.length})`, Pill],
                ["audit", "Audit Logs", History],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id === "audit") {
                    setAuditLoading(true);
                    void adminFetch(`/api/shops/${shop.slug}/audit-logs`)
                      .then((r) => (r.ok ? r.json() : null))
                      .then((d) => {
                        if (d?.logs) setAuditLogs(d.logs);
                      })
                      .finally(() => setAuditLoading(false));
                  }
                }}
                className={`whitespace-nowrap px-4 py-3 text-xs font-bold border-b-2 transition inline-flex items-center gap-1.5 ${
                  activeTab === id
                    ? "border-emerald-700 text-emerald-800 bg-white"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* OVERVIEW & QR TAB */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              {pending && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 flex flex-wrap items-center justify-between gap-2.5">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Pending approval — visitors cannot view this store until published.
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleDeleteShop()}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleSaveDetails({
                          is_published: true,
                          subscription_status: "active",
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                    >
                      Publish Live
                    </button>
                  </div>
                </div>
              )}
              {paused && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Website is paused — visitors currently see the Subscription Renewal page.
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-[10px] font-bold uppercase text-emerald-800">
                  Public Pharmacy Website
                </div>
                <div className="text-sm font-mono font-bold text-emerald-900 break-all mt-0.5">
                  {liveUrl}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-600">
                  <span>Active Plan: {features.tierName}</span>
                  <span className="text-emerald-700">{features.turnaround}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className={`px-2 py-0.5 rounded-full ${features.bilingualToggle ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-500"}`}>
                    {features.bilingualToggle ? "✓ Hindi + English" : "✕ English Only"}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full ${features.excelUpload ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-500"}`}>
                    {features.excelUpload ? "✓ Owner Excel Upload" : "✕ Manual Update Only"}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full ${features.fullPtrPtc ? "bg-sky-100 text-sky-800" : "bg-slate-200 text-slate-500"}`}>
                    {features.fullPtrPtc ? "✓ Mfg + PTR/PTC" : "✕ Basic Columns"}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full ${features.customDomain ? "bg-indigo-100 text-indigo-800" : "bg-slate-200 text-slate-500"}`}>
                    {features.customDomain ? "✓ Custom .in Domain" : "✕ Subdomain Only"}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500">
                  QR Kit: <strong>{features.qrKitLabel}</strong>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Subdomain Format
                </div>
                <div className="text-xs font-mono text-slate-700 break-all mt-0.5">
                  {subdomainUrl}
                </div>
              </div>
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 ${
                  features.excelUpload
                    ? "bg-sky-50/70 border-sky-200"
                    : "bg-amber-50 border-amber-200"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-[10px] font-bold uppercase ${
                      features.excelUpload ? "text-sky-800" : "text-amber-900"
                    }`}
                  >
                    Pharmacy Owner Login{" "}
                    {features.excelUpload
                      ? "(Self-Service Excel Upload)"
                      : "(Locked on Retail Starter)"}
                  </div>
                  <div
                    className={`text-xs font-mono truncate mt-0.5 ${
                      features.excelUpload ? "text-sky-900" : "text-amber-900"
                    }`}
                  >
                    {resolvedOrigin}/portal/{shop.slug}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      features.excelUpload ? "text-sky-700" : "text-amber-800"
                    }`}
                  >
                    {features.excelUpload
                      ? "Share this private link + 6-digit PIN (default: 123456, reset in Store Details tab)."
                      : "Upgrade to Retail Auto-Sync or Hospital Enterprise to unlock Owner Login."}
                  </div>
                </div>
                <Link
                  href={`/portal/${shop.slug}`}
                  target="_blank"
                  className={`shrink-0 text-xs font-bold hover:underline ${
                    features.excelUpload ? "text-sky-800" : "text-amber-900"
                  }`}
                >
                  {features.excelUpload ? "Open →" : "Preview Banner →"}
                </Link>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => void copyDeliveryMsg()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-4 h-4" />
                  Copy WhatsApp Message
                </button>
                <a
                  href={buildOwnerRenewalWhatsApp(
                    shop,
                    daysUntilRenewal(shop.renewal_date)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  Send Renewal Reminder
                </a>
              </div>

              {/* Set Subscription From Today */}
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#0A2240] uppercase tracking-wide">
                    Set Subscription From Today
                  </span>
                  <span className="font-bold text-emerald-700">
                    Valid till {formatIndianDate(shop.renewal_date)} (
                    {daysUntilRenewal(shop.renewal_date)}d)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["1 Month", 1],
                    ["3 Months", 3],
                    ["6 Months", 6],
                    ["1 Year", 12],
                    ["2 Years", 24],
                  ].map(([lbl, mo]) => (
                    <button
                      key={String(lbl)}
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSetDuration(Number(mo))}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="date"
                    value={ed.renewal_date}
                    onChange={(e) => setEd({ ...ed, renewal_date: e.target.value })}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void handleSaveDetails({ renewal_date: ed.renewal_date })
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-[#0A2240] hover:bg-slate-800 text-white text-xs font-bold"
                  >
                    Set Exact Expiry Date
                  </button>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center flex flex-col items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0A2240] uppercase tracking-wide">
                Scannable Counter QR
              </h3>
              <div className="my-5 p-3 rounded-2xl bg-white border-2 border-slate-900 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/qr?url=${encodeURIComponent(liveUrl)}&format=png`}
                  alt={`QR for ${shop.name}`}
                  className="w-44 h-44 block"
                />
              </div>
              <div className="w-full space-y-2">
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" />
                  Customize &amp; Download Poster
                </button>
                <a
                  href={`/api/qr?url=${encodeURIComponent(liveUrl)}&format=png`}
                  download={`${shop.slug}-qr-only.png`}
                  className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Plain QR Only (PNG)
                </a>
              </div>
            </div>
          </div>
        )}

        {/* STORE & COLOR THEME TAB */}
        {activeTab === "design" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
              <h3 className="text-base font-extrabold text-[#0A2240] flex items-center gap-2 mb-1">
                <Palette className="w-4 h-4 text-emerald-700" />
                Website Color Theme (Admin Only)
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Click any theme card to apply immediately.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {THEME_LIST.map((t) => {
                  const selected = ed.template === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveDetails({ template: t.id })}
                      className={`text-left p-3.5 rounded-2xl border-2 transition flex items-start gap-3 ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/50 shadow-sm"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                        <span
                          className="w-8 h-5 rounded-md border border-black/10 block"
                          style={{ backgroundColor: t.swatchPrimary }}
                        />
                        <div className="flex gap-1">
                          <span
                            className="w-3.5 h-2 rounded-sm block"
                            style={{ backgroundColor: t.swatchSecondary }}
                          />
                          <span
                            className="w-3.5 h-2 rounded-sm border border-slate-200 block"
                            style={{ backgroundColor: t.swatchBg }}
                          />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs text-slate-900">
                            {t.name}
                          </span>
                          {selected && <Check className="w-4 h-4 text-emerald-700" />}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {t.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <h3 className="text-base font-extrabold text-[#0A2240]">
                  Pharmacy, Licence &amp; Pharmacist Details
                </h3>
                <button
                  type="button"
                  onClick={() => void handleSaveDetails()}
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Store Name</label>
                  <input type="text" value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">City / District</label>
                  <input type="text" value={ed.city} onChange={(e) => setEd({ ...ed, city: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Shop Type</label>
                  <select
                    value={ed.shop_type}
                    onChange={(e) => {
                      const nextType = e.target.value as ShopType;
                      setEd({
                        ...ed,
                        shop_type: nextType,
                        plan_tier:
                          nextType === "hospital"
                            ? "enterprise"
                            : ed.plan_tier === "enterprise"
                              ? "starter"
                              : ed.plan_tier,
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="retail">Retail Medical Store</option>
                    <option value="hospital">Hospital Pharmacy (PTR/PTC)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Plan Tier</label>
                  <select
                    value={ed.plan_tier}
                    onChange={(e) => {
                      const nextPlan = e.target.value as PlanTier;
                      setEd({
                        ...ed,
                        plan_tier: nextPlan,
                        shop_type: nextPlan === "enterprise" ? "hospital" : "retail",
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="starter">Retail Starter (₹2,999/yr)</option>
                    <option value="autosync">Retail Auto-Sync (₹5,999/yr)</option>
                    <option value="enterprise">Hospital Enterprise (₹14,999/yr)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Form 20</label>
                  <input type="text" value={ed.form_20} onChange={(e) => setEd({ ...ed, form_20: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Form 21</label>
                  <input type="text" value={ed.form_21} onChange={(e) => setEd({ ...ed, form_21: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Licence Holder Name</label>
                  <input type="text" value={ed.owner_name} onChange={(e) => setEd({ ...ed, owner_name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Phone Number</label>
                  <input type="text" value={ed.phone} onChange={(e) => setEd({ ...ed, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Client Email (for approval email)</label>
                  <input type="email" value={ed.email} onChange={(e) => setEd({ ...ed, email: e.target.value })} placeholder="owner@gmail.com" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Timings</label>
                  <input type="text" value={ed.timings} onChange={(e) => setEd({ ...ed, timings: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Custom Domain (Optional)</label>
                  <input type="text" value={ed.custom_domain} onChange={(e) => setEd({ ...ed, custom_domain: e.target.value })} placeholder="sharmamedical.in" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
                  <p className="text-[10px] text-slate-500 mt-1">
                    After saving, also add this domain in Netlify/Vercel &amp; point client DNS (A/CNAME) to activate SSL.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Full Address</label>
                  <input type="text" value={ed.address} onChange={(e) => setEd({ ...ed, address: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Pharmacist Name</label>
                  <input type="text" value={ed.pharmacist_name} onChange={(e) => setEd({ ...ed, pharmacist_name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Qualification</label>
                    <input type="text" value={ed.pharmacist_qual} onChange={(e) => setEd({ ...ed, pharmacist_qual: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">UPPC Reg No.</label>
                    <input type="text" value={ed.uppc_reg_no} onChange={(e) => setEd({ ...ed, uppc_reg_no: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Reset Owner 6-Digit PIN (optional)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={ed.portal_pin}
                    onKeyDown={(e) => {
                      const allowed = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight", "Home", "End"];
                      if (!allowed.includes(e.key) && !e.ctrlKey && !e.metaKey && !/^[0-9]$/.test(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    onChange={(e) =>
                      setEd({
                        ...ed,
                        portal_pin: e.target.value.replace(/[^0-9]/g, "").slice(0, 6),
                      })
                    }
                    placeholder="Leave blank to keep existing (6 digits)"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tracking-widest"
                  />
                </div>
                <div className="flex items-end">
                  <label className="inline-flex items-start gap-2 text-xs font-bold text-slate-700 cursor-pointer pb-1.5">
                    <input
                      type="checkbox"
                      checked={ed.is_published && ed.subscription_status !== "suspended"}
                      onChange={(e) =>
                        setEd({
                          ...ed,
                          is_published: e.target.checked,
                          subscription_status: e.target.checked ? "active" : "suspended",
                        })
                      }
                      className="rounded border-slate-300 text-emerald-700 w-4 h-4 mt-0.5"
                    />
                    <span>
                      Published Live (Publicly Visible)
                      <span className="block text-[10px] font-normal text-slate-500">
                        Uncheck to pause site for renewal
                      </span>
                    </span>
                  </label>
                </div>
                <div className="sm:col-span-2 pt-3 border-t border-slate-100 flex items-center gap-3">
                  {shop.pharmacist_photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={shop.pharmacist_photo_url} alt={shop.pharmacist_name} className="w-14 h-16 rounded-xl object-cover border border-slate-200" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-1">Pharmacist Passport Photo</div>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="block text-xs text-slate-600 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 cursor-pointer" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MEDICINES TAB (With Status Dropdown on Every Row!) */}
        {activeTab === "stock" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#0A2240] flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    Excel / CSV Stock Importer
                  </h3>
                  <p className="text-xs text-slate-500">
                    Invalid or blank medicine status automatically displays as <strong>-</strong>.
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href="/api/template?format=xlsx" className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" /> Blank Excel
                  </a>
                  <a href="/api/template?format=csv" className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" /> Blank CSV
                  </a>
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 cursor-pointer">
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {stockFile ? `Selected: ${stockFile.name}` : "Click to select Excel (.xlsx / .xls) or CSV file"}
                  </span>
                  <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                  <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setStockFile(e.target.files?.[0] || null)} className="hidden" />
                </label>

                <div>
                  <div className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide mb-2">
                    How should this upload update existing medicines?
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        [
                          "merge",
                          "Keep Old + Update by Name",
                          "Recommended: matching names update price/status, new names get added.",
                        ],
                        [
                          "append",
                          "Keep Old + Add All New",
                          "Keeps existing list untouched and appends every row as new.",
                        ],
                        [
                          "replace",
                          "Replace Entire Old List",
                          "Deletes all old medicines and keeps only this uploaded file.",
                        ],
                      ] as const
                    ).map(([val, title, desc]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setCsvMode(val)}
                        className={`text-left p-3 rounded-xl border-2 transition ${
                          csvMode === val
                            ? val === "replace"
                              ? "border-rose-500 bg-rose-50"
                              : "border-emerald-600 bg-emerald-50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="text-xs font-extrabold text-slate-900">
                          {title}
                        </div>
                        <div className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                          {desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <textarea rows={2} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="Or paste CSV rows here (Brand,Generic,Manufacturer,PTR,PTC,MRP,Status)..." className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono" />

              <div className="flex justify-end">
                <button type="button" onClick={() => void handleImportSpreadsheet()} disabled={saving} className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5">
                  <Upload className="w-4 h-4" />
                  Import &amp; Publish Stock
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h3 className="text-base font-extrabold text-[#0A2240]">
                  Medicine Directory ({medicines.length})
                </h3>
                <input type="text" value={stockSearch} onChange={(e) => { setStockSearch(e.target.value); setMedPage(1); }} placeholder="Filter medicines..." className="w-full sm:w-64 px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <input type="text" placeholder="Brand Name*" value={newMed.brand} onChange={(e) => setNewMed({ ...newMed, brand: e.target.value })} className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                <input type="text" placeholder="Generic Salt" value={newMed.generic_salt} onChange={(e) => setNewMed({ ...newMed, generic_salt: e.target.value })} className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                <input type="text" placeholder="Manufacturer" value={newMed.manufacturer} onChange={(e) => setNewMed({ ...newMed, manufacturer: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                <input type="number" placeholder="MRP ₹" step="0.01" value={newMed.mrp} onChange={(e) => setNewMed({ ...newMed, mrp: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                <input type="number" placeholder="PTR ₹" step="0.01" value={newMed.ptr} onChange={(e) => setNewMed({ ...newMed, ptr: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                <input type="number" placeholder="PTC ₹" step="0.01" value={newMed.ptc} onChange={(e) => setNewMed({ ...newMed, ptc: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white" />
                <select value={newMed.status} onChange={(e) => setNewMed({ ...newMed, status: e.target.value as MedicineStatus })} className="col-span-1 sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                  <option value="Available">Available</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                  <option value="-">- (Not specified)</option>
                </select>
                <button type="button" onClick={() => void handleAddMedicine()} className="col-span-1 sm:col-span-2 py-2 px-3 rounded-lg bg-[#0A2240] text-white text-xs font-bold">
                  + Add Medicine
                </button>
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  No medicines added yet. Upload an Excel/CSV file or add a medicine above.
                </div>
              ) : (
                <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase bg-slate-50/50">
                        <th className="py-3 pr-3 pl-2">Medicine &amp; Salt</th>
                        <th className="py-3 px-2">PTR / PTC / MRP</th>
                        <th className="py-3 px-2">Status</th>
                        <th className="py-3 pl-2 pr-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedMedicines.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3 pl-2">
                            <div className="font-bold text-slate-900">{m.brand}</div>
                            <div className="text-[11px] text-slate-500">
                              {m.generic_salt} • {m.manufacturer}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                            ₹{Number(m.ptr).toFixed(0)} / ₹{Number(m.ptc).toFixed(0)} / ₹{Number(m.mrp).toFixed(0)}
                          </td>
                          <td className="py-2.5 px-2">
                            {/* Real Dropdown Selection Box for Medicine Status */}
                            <select
                              value={m.status}
                              onChange={(e) =>
                                void handleChangeMedStatus(m, e.target.value as MedicineStatus)
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border outline-none cursor-pointer ${statusSelectStyle(m.status)}`}
                            >
                              <option value="Available">Available</option>
                              <option value="Low Stock">Low Stock</option>
                              <option value="Out of Stock">Out of Stock</option>
                              <option value="-">-</option>
                            </select>
                          </td>
                          <td className="py-2.5 pl-2 pr-2 text-right">
                            <button
                              type="button"
                              onClick={() => void handleDeleteMed(m)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  totalItems={filteredMedicines.length}
                  currentPage={safeMedPage}
                  pageSize={medPageSize}
                  onPageChange={(page) => setMedPage(Math.max(1, Math.min(page, totalMedPages)))}
                  onPageSizeChange={(size) => {
                    setMedPageSize(size);
                    setMedPage(1);
                  }}
                  accentColor="#0A2240"
                />
                </>
              )}
            </div>
          </div>
        )}

        {/* AUDIT LOGS TAB */}
        {activeTab === "audit" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-base font-extrabold text-[#0A2240] flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-700" />
                Compliance Audit Logs
              </h3>
              <a href={`/api/shops/${shop.slug}/audit-logs?format=csv`} className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export CSV Proof
              </a>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {auditLoading && auditLogs.length === 0 ? (
                <div className="py-10 text-center text-slate-500">Loading logs...</div>
              ) : auditLogs.length === 0 ? (
                <div className="py-10 text-center text-slate-500">No logs yet.</div>
              ) : (
                auditLogs.map((l) => (
                  <div key={l.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900">{l.summary}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {l.performed_by} • <code className="bg-slate-100 px-1.5 py-0.5 rounded">{l.action}</code>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 whitespace-nowrap">
                      {formatIndianDate(l.created_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <QrPosterModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shopName={shop.name}
        shopSlug={shop.slug}
        form20={shop.form_20}
        form21={shop.form_21}
        liveUrl={liveUrl}
        displayUrl={liveUrl}
        template={shop.template}
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-xl border text-xs sm:text-sm font-semibold flex items-center gap-2.5 ${
            toast.kind === "err"
              ? "bg-rose-700 text-white border-rose-800"
              : "bg-[#0A2240] text-white border-slate-700"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.kind === "err" ? "bg-rose-200" : "bg-emerald-400"
            }`}
          />
          <span>{toast.msg}</span>
        </div>
      )}
    </AdminShell>
  );
}
