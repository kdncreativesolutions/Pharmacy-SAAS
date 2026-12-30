"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  History,
  LogOut,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { SAMPLE_CSV_CONTENT } from "@/lib/csv";
import {
  buildWhatsAppDeliveryMessage,
  daysUntilRenewal,
  formatIndianDate,
  PLAN_META,
} from "@/lib/defaults";
import type {
  Medicine,
  MedicineStatus,
  OnboardingRequest,
  PlanTier,
  PublicShop,
  ShopTemplate,
  ShopType,
  StockAuditLog,
  SubscriptionStatus,
} from "@/lib/types";
import { QrPosterModal } from "./QrPosterModal";

interface AdminDashboardProps {
  initialShops: PublicShop[];
  initialRequests: OnboardingRequest[];
  backend: "supabase" | "local";
  appBaseUrl: string;
  rootDomain: string;
}

const NEXT_STATUS: Record<MedicineStatus, MedicineStatus> = {
  Available: "Low Stock",
  "Low Stock": "Out of Stock",
  "Out of Stock": "Available",
};

export function AdminDashboard({
  initialShops,
  initialRequests,
  backend,
  appBaseUrl,
  rootDomain,
}: AdminDashboardProps) {
  const router = useRouter();
  const [shops, setShops] = useState<PublicShop[]>(initialShops);
  const [requests, setRequests] = useState<OnboardingRequest[]>(initialRequests);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialShops[0]?.slug || ""
  );
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [auditLogs, setAuditLogs] = useState<StockAuditLog[]>([]);
  const [activeView, setActiveView] = useState<"editor" | "leads">("editor");
  const [qrOpen, setQrOpen] = useState(false);

  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  // Shop editor form state
  const activeShop = shops.find((s) => s.slug === selectedSlug) || shops[0];
  const [ed, setEd] = useState({
    name: "",
    city: "",
    shop_type: "retail" as ShopType,
    template: "emerald" as ShopTemplate,
    plan_tier: "autosync" as PlanTier,
    custom_domain: "",
    phone: "",
    form_20: "",
    form_21: "",
    owner_name: "",
    timings: "",
    address: "",
    pharmacist_name: "",
    pharmacist_qual: "",
    uppc_reg_no: "",
    portal_pin: "",
    subscription_status: "active" as SubscriptionStatus,
    renewal_date: "",
    is_published: true,
  });

  // CSV importer state
  const [csvText, setCsvText] = useState("");
  const [csvMode, setCsvMode] = useState<"replace" | "append">("replace");

  // Add single medicine state
  const [newMed, setNewMed] = useState({
    brand: "",
    generic_salt: "",
    manufacturer: "",
    ptr: "",
    ptc: "",
    mrp: "",
    status: "Available" as MedicineStatus,
  });

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  // Sync editor form when selected shop changes
  useEffect(() => {
    if (!activeShop) return;
    setEd({
      name: activeShop.name,
      city: activeShop.city,
      shop_type: activeShop.shop_type,
      template: activeShop.template,
      plan_tier: activeShop.plan_tier,
      custom_domain: activeShop.custom_domain || "",
      phone: activeShop.phone,
      form_20: activeShop.form_20,
      form_21: activeShop.form_21,
      owner_name: activeShop.owner_name,
      timings: activeShop.timings,
      address: activeShop.address,
      pharmacist_name: activeShop.pharmacist_name,
      pharmacist_qual: activeShop.pharmacist_qual,
      uppc_reg_no: activeShop.uppc_reg_no,
      portal_pin: "",
      subscription_status: activeShop.subscription_status,
      renewal_date: activeShop.renewal_date,
      is_published: activeShop.is_published,
    });

    // Fetch medicines and audit logs for selected shop
    void loadShopDetails(activeShop.slug);
  }, [activeShop?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadShopDetails(slug: string) {
    const [medRes, logRes] = await Promise.all([
      fetch(`/api/shops/${slug}/medicines`),
      fetch(`/api/shops/${slug}/audit-logs`),
    ]);
    if (medRes.ok) {
      const md = await medRes.json();
      setMedicines(md.medicines || []);
    }
    if (logRes.ok) {
      const ld = await logRes.json();
      setAuditLogs(ld.logs || []);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleAddNewShop() {
    setSaving(true);
    try {
      const res = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "New Medical Store",
          city: "Lucknow",
          shop_type: "retail",
          template: "emerald",
          plan_tier: "starter",
          form_20: "UP32/20/2026/000001",
          form_21: "UP32/21/2026/000002",
          owner_name: "Store Owner Name",
          address: "Main Market, Uttar Pradesh",
          phone: "+91 98000 00000",
          pharmacist_name: "Pharmacist Name",
          pharmacist_qual: "D.Pharm",
          uppc_reg_no: "UPPC-00000",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to add shop");
        return;
      }
      setShops((prev) => [data.shop, ...prev]);
      setSelectedSlug(data.shop.slug);
      setActiveView("editor");
      showToast("New shop created! Edit details and click Save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDetails() {
    if (!activeShop) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        ...ed,
        custom_domain: ed.custom_domain.trim() || null,
      };
      if (!ed.portal_pin.trim()) {
        delete payload.portal_pin;
      }
      const res = await fetch(`/api/shops/${activeShop.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Save failed");
        return;
      }
      setShops((prev) =>
        prev.map((s) => (s.slug === activeShop.slug ? data.shop : s))
      );
      setEd((prev) => ({ ...prev, portal_pin: "" }));
      void loadShopDetails(activeShop.slug);
      showToast("Shop details saved & live!");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteShop() {
    if (!activeShop) return;
    const confirmed = window.confirm(
      `Delete "${activeShop.name}" and all its medicines & audit logs?`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/shops/${activeShop.slug}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const remaining = shops.filter((s) => s.slug !== activeShop.slug);
      setShops(remaining);
      setSelectedSlug(remaining[0]?.slug || "");
      showToast("Shop deleted.");
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeShop) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/shops/${activeShop.slug}/photo`, {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Photo upload failed");
      return;
    }
    setShops((prev) =>
      prev.map((s) =>
        s.slug === activeShop.slug
          ? { ...s, pharmacist_photo_url: data.url }
          : s
      )
    );
    showToast("Pharmacist passport photo uploaded!");
  }

  async function handleConfirmWeekly() {
    if (!activeShop) return;
    const res = await fetch(`/api/shops/${activeShop.slug}/confirm`, {
      method: "POST",
    });
    const data = await res.json();
    if (res.ok) {
      setShops((prev) =>
        prev.map((s) =>
          s.slug === activeShop.slug
            ? { ...s, stock_last_updated: data.stock_last_updated }
            : s
        )
      );
      void loadShopDetails(activeShop.slug);
      showToast(`Weekly stock confirmed for ${activeShop.name}!`);
    }
  }

  async function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    showToast("CSV loaded! Click Import & Publish Stock.");
  }

  async function handleImportCsv() {
    if (!activeShop) return;
    if (!csvText.trim()) {
      showToast("Select a CSV file or paste rows first.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/shops/${activeShop.slug}/import-csv`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText, mode: csvMode }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "CSV import failed");
        return;
      }
      setCsvText("");
      setShops((prev) =>
        prev.map((s) =>
          s.slug === activeShop.slug
            ? { ...s, stock_last_updated: data.stock_last_updated }
            : s
        )
      );
      void loadShopDetails(activeShop.slug);
      showToast(
        `Imported ${data.imported} medicines (${data.detectedFormat})!`
      );
    } finally {
      setSaving(false);
    }
  }

  function downloadSampleCsv() {
    const blob = new Blob([SAMPLE_CSV_CONTENT], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "up-fsda-sample-stock.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleAddMedicine() {
    if (!activeShop || !newMed.brand.trim()) {
      showToast("Enter a Brand Name first.");
      return;
    }
    const res = await fetch(`/api/shops/${activeShop.slug}/medicines`, {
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
    if (res.ok) {
      setNewMed({
        brand: "",
        generic_salt: "",
        manufacturer: "",
        ptr: "",
        ptc: "",
        mrp: "",
        status: "Available",
      });
      void loadShopDetails(activeShop.slug);
      showToast("Medicine added & date refreshed!");
    }
  }

  async function handleCycleMedStatus(med: Medicine) {
    if (!activeShop) return;
    const next = NEXT_STATUS[med.status];
    const res = await fetch(
      `/api/shops/${activeShop.slug}/medicines/${med.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      setMedicines((prev) =>
        prev.map((m) => (m.id === med.id ? data.medicine : m))
      );
      showToast(`${med.brand} → ${next}`);
    }
  }

  async function handleDeleteMed(medId: string) {
    if (!activeShop) return;
    const res = await fetch(
      `/api/shops/${activeShop.slug}/medicines/${medId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setMedicines((prev) => prev.filter((m) => m.id !== medId));
      void loadShopDetails(activeShop.slug);
      showToast("Medicine removed.");
    }
  }

  async function handleUpdateLeadStatus(
    id: string,
    status: "pending" | "approved" | "archived"
  ) {
    const res = await fetch(`/api/onboarding/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setRequests((prev) => prev.map((r) => (r.id === id ? data.request : r)));
      showToast(`Lead marked as ${status}.`);
    }
  }

  async function copyDeliveryMessage() {
    if (!activeShop) return;
    const liveUrl = `${appBaseUrl.replace(/\/$/, "")}/${activeShop.slug}`;
    const portalUrl = `${appBaseUrl.replace(/\/$/, "")}/portal/${activeShop.slug}`;
    const msg = buildWhatsAppDeliveryMessage(activeShop, liveUrl, portalUrl);
    await navigator.clipboard.writeText(msg);
    showToast("WhatsApp delivery message copied!");
  }

  const liveUrl = activeShop
    ? activeShop.custom_domain
      ? `https://${activeShop.custom_domain}`
      : `${appBaseUrl.replace(/\/$/, "")}/${activeShop.slug}`
    : "";
  const subdomainUrl = activeShop
    ? `https://${activeShop.slug}.${rootDomain}`
    : "";
  const pendingLeadsCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 leading-tight text-sm sm:text-base">
                  MedVerify <span className="text-emerald-700">UP</span> Admin
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Database className="w-3 h-3" />
                  {backend === "supabase" ? (
                    <span className="text-emerald-700 font-semibold">
                      Supabase PostgreSQL Connected
                    </span>
                  ) : (
                    <span className="text-amber-700 font-semibold">
                      Local Demo Mode (data/local-db.json)
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView("editor")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeView === "editor"
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Pharmacies ({shops.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveView("leads")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeView === "leads"
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Onboarding Leads
              {pendingLeadsCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px]">
                  {pendingLeadsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleAddNewShop}
              disabled={saving}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Shop
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeView === "leads" ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">
                Public Onboarding Form Submissions
              </h2>
              <p className="text-xs text-slate-500">
                Every form submission automatically creates a live preview shop
                and logs it here for verification.
              </p>
            </div>
            {requests.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No onboarding requests yet. Submit the form on the landing page
                to test.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-3 px-4">Store &amp; City</th>
                      <th className="py-3 px-3">Licence / Pharmacist</th>
                      <th className="py-3 px-3">Plan / Type</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">
                            {r.store_name}
                          </div>
                          <div className="text-slate-500">
                            {r.owner_name} • {r.phone}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-mono">{r.form_20}</div>
                          <div className="text-slate-500">
                            {r.pharmacist_name} ({r.uppc_reg_no})
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold capitalize">
                            {r.shop_type}
                          </div>
                          <div className="text-slate-500">
                            {PLAN_META[r.plan_tier]?.label || r.plan_tier}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                              r.status === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : r.status === "archived"
                                  ? "bg-slate-100 text-slate-600"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleUpdateLeadStatus(r.id, "approved")}
                            className="text-emerald-700 hover:underline font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateLeadStatus(r.id, "archived")}
                            className="text-slate-500 hover:underline font-semibold"
                          >
                            Archive
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : !activeShop ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <p className="text-sm text-slate-600 mb-4">
              No pharmacies yet. Click below to create your first store.
            </p>
            <button
              type="button"
              onClick={handleAddNewShop}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
            >
              + Create First Pharmacy
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Client Pharmacies
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {shops.length}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                  {shops.map((s) => {
                    const active = s.slug === activeShop.slug;
                    const days = daysUntilRenewal(s.renewal_date);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSlug(s.slug)}
                        className={`w-full text-left px-4 py-3.5 transition flex items-start justify-between gap-2 ${
                          active
                            ? "bg-emerald-50/80 border-l-4 border-emerald-700"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-900 truncate">
                            {s.name}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {s.city} • Updated{" "}
                            {formatIndianDate(s.stock_last_updated)}
                          </div>
                          {days <= 30 && (
                            <div
                              className={`text-[10px] font-bold mt-1 ${
                                days < 0 ? "text-rose-600" : "text-amber-700"
                              }`}
                            >
                              {days < 0
                                ? `Expired ${Math.abs(days)}d ago (15d grace)`
                                : `Renewal in ${days}d`}
                            </div>
                          )}
                        </div>
                        <span
                          className={`shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            s.shop_type === "hospital"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {s.shop_type}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Client Delivery Box */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Client Delivery Box
                </h3>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Live Sub-Path URL
                    </div>
                    <div className="text-xs font-mono font-bold text-emerald-700 break-all">
                      {liveUrl}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Wildcard Subdomain URL
                    </div>
                    <div className="text-xs font-mono text-slate-700 break-all">
                      {subdomainUrl}
                    </div>
                  </div>
                  {activeShop.custom_domain && (
                    <div>
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">
                        Custom Domain (Tier 3)
                      </div>
                      <div className="text-xs font-mono font-semibold text-sky-700 break-all">
                        https://{activeShop.custom_domain}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Owner PIN Portal
                    </div>
                    <Link
                      href={`/portal/${activeShop.slug}`}
                      className="text-xs font-mono text-sky-700 hover:underline break-all"
                    >
                      /portal/{activeShop.slug}
                    </Link>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setQrOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4" />
                    Open Printable Counter QR
                  </button>
                  <button
                    type="button"
                    onClick={copyDeliveryMessage}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-4 h-4" />
                    Copy WhatsApp Delivery Message
                  </button>
                  <Link
                    href={`/${activeShop.slug}`}
                    target="_blank"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition inline-flex items-center justify-center gap-1.5"
                  >
                    Open Live Shop Page
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-8 space-y-6">
              {/* 1-Click Weekly Stock Confirmation */}
              <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Weekly Compliance Stamp
                  </div>
                  <div className="text-sm text-emerald-900 mt-0.5">
                    Last Updated:{" "}
                    <strong>
                      {formatIndianDate(activeShop.stock_last_updated)}
                    </strong>
                  </div>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Tap once when a shop confirms no stock changes this week.
                    Logs automatically in audit history.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmWeekly}
                  className="shrink-0 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow transition inline-flex items-center justify-center gap-2"
                >
                  <Check className="w-5 h-5" />
                  1-Click Confirm (Today)
                </button>
              </div>

              {/* Shop Details Editor */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Shop Details &amp; Template Editor
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDeleteShop}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveDetails}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm transition"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Store / Pharmacy Name
                    </label>
                    <input
                      type="text"
                      value={ed.name}
                      onChange={(e) => setEd({ ...ed, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      City / District
                    </label>
                    <input
                      type="text"
                      value={ed.city}
                      onChange={(e) => setEd({ ...ed, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Shop Type
                    </label>
                    <select
                      value={ed.shop_type}
                      onChange={(e) =>
                        setEd({ ...ed, shop_type: e.target.value as ShopType })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="retail">Retail Medical Store</option>
                      <option value="hospital">
                        Hospital Pharmacy (PTR/PTC)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Website Template
                    </label>
                    <select
                      value={ed.template}
                      onChange={(e) =>
                        setEd({
                          ...ed,
                          template: e.target.value as ShopTemplate,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="emerald">Medical Emerald</option>
                      <option value="navy">Hospital Navy</option>
                      <option value="minimal">Minimal 4G Fast</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Plan Tier
                    </label>
                    <select
                      value={ed.plan_tier}
                      onChange={(e) =>
                        setEd({ ...ed, plan_tier: e.target.value as PlanTier })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="budget">Budget Starter (₹1,499/yr)</option>
                      <option value="starter">Retail Starter (₹2,999/yr)</option>
                      <option value="autosync">
                        Retail Auto-Sync (₹5,999/yr)
                      </option>
                      <option value="enterprise">
                        Hospital Enterprise (₹14,999/yr)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={ed.phone}
                      onChange={(e) => setEd({ ...ed, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Drug Licence Form 20
                    </label>
                    <input
                      type="text"
                      value={ed.form_20}
                      onChange={(e) =>
                        setEd({ ...ed, form_20: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Drug Licence Form 21
                    </label>
                    <input
                      type="text"
                      value={ed.form_21}
                      onChange={(e) =>
                        setEd({ ...ed, form_21: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Licence Holder Name
                    </label>
                    <input
                      type="text"
                      value={ed.owner_name}
                      onChange={(e) =>
                        setEd({ ...ed, owner_name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Shop Timings
                    </label>
                    <input
                      type="text"
                      value={ed.timings}
                      onChange={(e) =>
                        setEd({ ...ed, timings: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Licensed Premises Address
                    </label>
                    <input
                      type="text"
                      value={ed.address}
                      onChange={(e) =>
                        setEd({ ...ed, address: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Pharmacist Name
                    </label>
                    <input
                      type="text"
                      value={ed.pharmacist_name}
                      onChange={(e) =>
                        setEd({ ...ed, pharmacist_name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Qualification &amp; UPPC Reg. No.
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={ed.pharmacist_qual}
                        onChange={(e) =>
                          setEd({ ...ed, pharmacist_qual: e.target.value })
                        }
                        placeholder="B.Pharm"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <input
                        type="text"
                        value={ed.uppc_reg_no}
                        onChange={(e) =>
                          setEd({ ...ed, uppc_reg_no: e.target.value })
                        }
                        placeholder="UPPC-12345"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Renewal Date &amp; Status
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={ed.renewal_date}
                        onChange={(e) =>
                          setEd({ ...ed, renewal_date: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <select
                        value={ed.subscription_status}
                        onChange={(e) =>
                          setEd({
                            ...ed,
                            subscription_status: e.target
                              .value as SubscriptionStatus,
                          })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white outline-none focus:ring-2 focus:ring-emerald-600"
                      >
                        <option value="active">Active</option>
                        <option value="grace">Grace (15d)</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Reset Owner Portal PIN (optional)
                    </label>
                    <input
                      type="text"
                      value={ed.portal_pin}
                      onChange={(e) =>
                        setEd({ ...ed, portal_pin: e.target.value })
                      }
                      placeholder="Leave blank to keep current (demo: 1234)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Custom Domain (Optional — Hospital / Premium Tier)
                    </label>
                    <input
                      type="text"
                      value={ed.custom_domain}
                      onChange={(e) =>
                        setEd({ ...ed, custom_domain: e.target.value })
                      }
                      placeholder="e.g. sharmamedical.in (point DNS A/CNAME to Vercel)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Upload Pharmacist Passport Photo (JPG/PNG/WebP, max 3MB)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      {activeShop.pharmacist_photo_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeShop.pharmacist_photo_url}
                          alt={activeShop.pharmacist_name}
                          className="w-12 h-14 rounded-lg object-cover border border-slate-200"
                        />
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoUpload}
                        className="block text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Smart CSV Importer */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Weekly Stock CSV Importer (Marg / Vyapar / Tally)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Auto-detects headers, converts qty=0 to Out of Stock, and
                      strips private supplier notes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadSampleCsv}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Sample CSV
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFile}
                      className="block text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                    />
                    <select
                      value={csvMode}
                      onChange={(e) =>
                        setCsvMode(e.target.value as "replace" | "append")
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="replace">Replace entire stock list</option>
                      <option value="append">Append to existing list</option>
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder={
                      "Brand,Generic,Manufacturer,PTR,PTC,MRP,Status\nDolo 650 Tablet,Paracetamol 650mg,Micro Labs,22.40,30.00,33.76,Available"
                    }
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-emerald-600 outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleImportCsv}
                      disabled={saving}
                      className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm transition inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-4 h-4" />
                      Import &amp; Publish Stock
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Stock Manager */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Quick Medicine Stock Manager
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any status badge to cycle: Available → Low Stock →
                      Out of Stock.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {medicines.length} items
                  </span>
                </div>

                {/* Add Medicine */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="text"
                    placeholder="Brand Name*"
                    value={newMed.brand}
                    onChange={(e) =>
                      setNewMed({ ...newMed, brand: e.target.value })
                    }
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Generic Salt"
                    value={newMed.generic_salt}
                    onChange={(e) =>
                      setNewMed({ ...newMed, generic_salt: e.target.value })
                    }
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Manufacturer"
                    value={newMed.manufacturer}
                    onChange={(e) =>
                      setNewMed({ ...newMed, manufacturer: e.target.value })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="number"
                    placeholder="MRP ₹"
                    step="0.01"
                    value={newMed.mrp}
                    onChange={(e) =>
                      setNewMed({ ...newMed, mrp: e.target.value })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="number"
                    placeholder="PTR ₹"
                    step="0.01"
                    value={newMed.ptr}
                    onChange={(e) =>
                      setNewMed({ ...newMed, ptr: e.target.value })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="number"
                    placeholder="PTC ₹"
                    step="0.01"
                    value={newMed.ptc}
                    onChange={(e) =>
                      setNewMed({ ...newMed, ptc: e.target.value })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <select
                    value={newMed.status}
                    onChange={(e) =>
                      setNewMed({
                        ...newMed,
                        status: e.target.value as MedicineStatus,
                      })
                    }
                    className="col-span-1 sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="Available">Available</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMedicine}
                    className="col-span-1 sm:col-span-2 py-1.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                  >
                    + Add Medicine
                  </button>
                </div>

                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase">
                        <th className="py-2.5 pr-3">Medicine &amp; Salt</th>
                        <th className="py-2.5 px-2">PTR / PTC / MRP</th>
                        <th className="py-2.5 px-2">Status (Click)</th>
                        <th className="py-2.5 pl-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medicines.map((m) => {
                        const badgeColor =
                          m.status === "Available"
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : m.status === "Low Stock"
                              ? "bg-amber-100 text-amber-800 border-amber-200"
                              : "bg-rose-100 text-rose-800 border-rose-200";
                        return (
                          <tr key={m.id} className="hover:bg-slate-50">
                            <td className="py-2.5 pr-3">
                              <div className="font-bold text-slate-900">
                                {m.brand}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {m.generic_salt} • {m.manufacturer}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-slate-700 font-medium whitespace-nowrap">
                              ₹{Number(m.ptr).toFixed(0)} / ₹
                              {Number(m.ptc).toFixed(0)} / ₹
                              {Number(m.mrp).toFixed(0)}
                            </td>
                            <td className="py-2.5 px-2">
                              <button
                                type="button"
                                onClick={() => handleCycleMedStatus(m)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition hover:opacity-80 ${badgeColor}`}
                              >
                                {m.status}
                              </button>
                            </td>
                            <td className="py-2.5 pl-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteMed(m.id)}
                                className="text-rose-600 hover:text-rose-800 font-semibold text-xs"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Compliance Audit Logs (Hospital Enterprise Tier) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-700" />
                    Compliance Audit Logs
                  </h2>
                  <a
                    href={`/api/shops/${activeShop.slug}/audit-logs?format=csv`}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Audit CSV
                  </a>
                </div>
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto text-xs">
                  {auditLogs.map((l) => (
                    <div
                      key={l.id}
                      className="py-2.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {l.summary}
                        </span>
                        <div className="text-[11px] text-slate-500">
                          {l.performed_by} •{" "}
                          <code className="bg-slate-100 px-1 rounded">
                            {l.action}
                          </code>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 whitespace-nowrap">
                        {formatIndianDate(l.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {activeShop && (
        <QrPosterModal
          open={qrOpen}
          onClose={() => setQrOpen(false)}
          shopName={activeShop.name}
          form20={activeShop.form_20}
          form21={activeShop.form_21}
          liveUrl={liveUrl}
          displayUrl={subdomainUrl}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 text-xs sm:text-sm font-medium flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
