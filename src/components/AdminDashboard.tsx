"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  BarChart3,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Palette,
  PauseCircle,
  Pill,
  PlayCircle,
  Plus,
  QrCode,
  Search,
  Settings2,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  buildWhatsAppDeliveryMessage,
  daysUntilRenewal,
  formatIndianDate,
  PLAN_META,
} from "@/lib/defaults";
import { getShopTheme, THEME_LIST } from "@/lib/themes";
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

type MainSection = "dashboard" | "manage" | "leads";
type ShopSubTab = "overview" | "design" | "stock" | "audit";

const NEXT_STATUS: Record<MedicineStatus, MedicineStatus> = {
  Available: "Low Stock",
  "Low Stock": "Out of Stock",
  "Out of Stock": "-",
  "-": "Available",
};

function isShopPaused(s: PublicShop): boolean {
  return !s.is_published || s.subscription_status === "suspended";
}

function dateFromTodayMonths(months: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setMonth(d.getMonth() + months);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
  const msg = `Namaste ${shop.owner_name} ji,\n\nGentle reminder: your UP FSDA compliance website for *${shop.name}* ${dueText} (${formatIndianDate(shop.renewal_date)}).\n\nPlease renew your annual subscription to avoid automatic website pause.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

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
  const [mainSection, setMainSection] = useState<MainSection>("dashboard");
  const [shopTab, setShopTab] = useState<ShopSubTab>("overview");

  const [dirSearch, setDirSearch] = useState("");
  const [dirFilter, setDirFilter] = useState<"all" | "active" | "renewal" | "paused">("all");
  const [dirDateFrom, setDirDateFrom] = useState("");
  const [dirDateTo, setDirDateTo] = useState("");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [sidebarType, setSidebarType] = useState<"all" | ShopType>("all");
  const [stockSearch, setStockSearch] = useState("");

  const [qrOpen, setQrOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const [saving, setSaving] = useState(false);

  const activeShop = shops.find((s) => s.slug === selectedSlug) || shops[0];

  const [ed, setEd] = useState({
    name: "",
    city: "",
    shop_type: "retail" as ShopType,
    template: "emerald" as ShopTemplate,
    plan_tier: "starter" as PlanTier,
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

  const [createForm, setCreateForm] = useState({
    name: "",
    city: "Lucknow",
    shop_type: "retail" as ShopType,
    template: "emerald" as ShopTemplate,
    plan_tier: "starter" as PlanTier,
    phone: "",
    form_20: "",
    form_21: "",
    owner_name: "",
    address: "",
    pharmacist_name: "",
    pharmacist_qual: "B.Pharm",
    uppc_reg_no: "",
    renewal_date: dateFromTodayMonths(12),
  });

  const [stockFile, setStockFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [csvMode, setCsvMode] = useState<"replace" | "append">("replace");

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
    setTimeout(() => setToast(null), 3500);
  }

  // Automatic 15-minute idle session logout
  useEffect(() => {
    const IDLE_LIMIT_MS = 15 * 60 * 1000;
    let timer: ReturnType<typeof setTimeout>;

    const performLogout = async () => {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      router.push("/admin/login?reason=timeout");
      router.refresh();
    };

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void performLogout();
      }, IDLE_LIMIT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [router]);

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
    if (mainSection === "manage") {
      void loadShopDetails(activeShop.slug);
    }
  }, [activeShop?.slug, mainSection]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadShopDetails(slug: string) {
    // Clear previous shop's data immediately so stale medicines never leak across stores
    setMedicines([]);
    setAuditLogs([]);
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

  // Real metrics & chart math
  const stats = useMemo(() => {
    const total = shops.length;
    const retail = shops.filter((s) => s.shop_type === "retail").length;
    const hospital = shops.filter((s) => s.shop_type === "hospital").length;
    const paused = shops.filter((s) => isShopPaused(s)).length;
    const expired = shops.filter(
      (s) => !isShopPaused(s) && daysUntilRenewal(s.renewal_date) < 0
    ).length;
    const dueSoon = shops.filter((s) => {
      const d = daysUntilRenewal(s.renewal_date);
      return !isShopPaused(s) && d >= 0 && d <= 30;
    }).length;
    const healthyActive = Math.max(0, total - paused - expired - dueSoon);
    const pendingLeads = requests.filter((r) => r.status === "pending").length;

    const renewalAlerts = shops
      .map((s) => ({ shop: s, days: daysUntilRenewal(s.renewal_date) }))
      .filter((x) => x.days <= 30)
      .sort((a, b) => a.days - b.days);

    const byPlan = {
      starter: shops.filter((s) => s.plan_tier === "starter" || s.plan_tier === "budget").length,
      autosync: shops.filter((s) => s.plan_tier === "autosync").length,
      enterprise: shops.filter((s) => s.plan_tier === "enterprise").length,
    };

    return {
      total,
      retail,
      hospital,
      paused,
      expired,
      dueSoon,
      healthyActive,
      pendingLeads,
      renewalAlerts,
      byPlan,
    };
  }, [shops, requests]);

  const directoryShops = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return shops.filter((s) => {
      const paused = isShopPaused(s);
      const d = daysUntilRenewal(s.renewal_date);
      const matchFilter =
        dirFilter === "all" ||
        (dirFilter === "active" && !paused) ||
        (dirFilter === "paused" && paused) ||
        (dirFilter === "renewal" && d <= 30);
      const matchFrom = !dirDateFrom || s.renewal_date >= dirDateFrom;
      const matchTo = !dirDateTo || s.renewal_date <= dirDateTo;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.owner_name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q);
      return matchFilter && matchFrom && matchTo && matchQuery;
    });
  }, [shops, dirSearch, dirFilter, dirDateFrom, dirDateTo]);

  const sidebarShops = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return shops.filter((s) => {
      const matchType = sidebarType === "all" || s.shop_type === sidebarType;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [shops, sidebarSearch, sidebarType]);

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

  const resolvedOrigin = useMemo(() => {
    if (typeof window !== "undefined") return window.location.origin;
    return appBaseUrl.replace(/\/$/, "");
  }, [appBaseUrl]);

  const liveUrl = activeShop
    ? activeShop.custom_domain
      ? `https://${activeShop.custom_domain.replace(/^https?:\/\//, "")}`
      : `${resolvedOrigin}/${activeShop.slug}`
    : "";
  const subdomainUrl = activeShop
    ? `https://${activeShop.slug}.${rootDomain}`
    : "";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function openShopManager(slug: string, tab: ShopSubTab = "overview") {
    setSelectedSlug(slug);
    setShopTab(tab);
    setMainSection("manage");
  }

  async function handleTogglePause(shop: PublicShop) {
    const pausedNow = isShopPaused(shop);
    const nextPatch = pausedNow
      ? { is_published: true, subscription_status: "active" as SubscriptionStatus }
      : { is_published: false, subscription_status: "suspended" as SubscriptionStatus };

    const confirmMsg = pausedNow
      ? `Resume live website for "${shop.name}"?`
      : `Pause website for "${shop.name}"? Visitors will see the Subscription Renewal / Contact Support page.`;
    if (!window.confirm(confirmMsg)) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/shops/${shop.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextPatch),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to update status.", "err");
        return;
      }
      setShops((prev) =>
        prev.map((s) => (s.slug === shop.slug ? data.shop : s))
      );
      showToast(
        pausedNow
          ? `${shop.name} is now LIVE again!`
          : `${shop.name} paused — showing Renewal / Support page.`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteShop(shop: PublicShop) {
    if (
      !window.confirm(
        `Permanently DELETE "${shop.name}" and all its medicines & audit logs? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/shops/${shop.slug}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = shops.filter((s) => s.slug !== shop.slug);
      setShops(remaining);
      if (selectedSlug === shop.slug) {
        setSelectedSlug(remaining[0]?.slug || "");
        setMainSection("dashboard");
      }
      showToast(`Deleted "${shop.name}".`);
    } else {
      showToast("Failed to delete pharmacy.", "err");
    }
  }

  async function handleCreateShopSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.form_20.trim() || !createForm.form_21.trim()) {
      showToast("Please fill all required pharmacy fields.", "err");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to create pharmacy.", "err");
        return;
      }
      setShops((prev) => [data.shop, ...prev]);
      setSelectedSlug(data.shop.slug);
      setMainSection("manage");
      setShopTab("overview");
      setAddModalOpen(false);
      setCreateForm({
        name: "",
        city: "Lucknow",
        shop_type: "retail",
        template: "emerald",
        plan_tier: "starter",
        phone: "",
        form_20: "",
        form_21: "",
        owner_name: "",
        address: "",
        pharmacist_name: "",
        pharmacist_qual: "B.Pharm",
        uppc_reg_no: "",
        renewal_date: dateFromTodayMonths(12),
      });
      showToast(`${data.shop.name} created & live!`);
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickExtendSubscription(shop: PublicShop, months: number) {
    // Always calculate subscription expiry strictly from TODAY
    const newDate = dateFromTodayMonths(months);
    setSaving(true);
    try {
      const res = await fetch(`/api/shops/${shop.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          renewal_date: newDate,
          subscription_status: "active",
          is_published: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to update subscription.", "err");
        return;
      }
      setShops((prev) =>
        prev.map((s) => (s.slug === shop.slug ? data.shop : s))
      );
      if (activeShop?.slug === shop.slug) {
        setEd((prev) => ({
          ...prev,
          renewal_date: newDate,
          subscription_status: "active",
          is_published: true,
        }));
      }
      showToast(
        `${shop.name} set to ${formatIndianDate(newDate)} (${months} mo from today)!`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDetails(overridePatch?: Partial<typeof ed>) {
    if (!activeShop) return;
    setSaving(true);
    try {
      const source = overridePatch ? { ...ed, ...overridePatch } : ed;
      const payload: Record<string, unknown> = {
        ...source,
        custom_domain: source.custom_domain.trim() || null,
      };
      if (!source.portal_pin.trim()) delete payload.portal_pin;

      const res = await fetch(`/api/shops/${activeShop.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Save failed.", "err");
        return;
      }
      setShops((prev) =>
        prev.map((s) => (s.slug === activeShop.slug ? data.shop : s))
      );
      setEd((prev) => ({
        ...prev,
        ...(overridePatch || {}),
        portal_pin: "",
      }));
      void loadShopDetails(activeShop.slug);
      showToast(
        overridePatch?.template
          ? `Theme switched to ${getShopTheme(overridePatch.template).name}!`
          : "Store details saved!"
      );
    } finally {
      setSaving(false);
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
      showToast(data.error || "Photo upload failed.", "err");
      return;
    }
    setShops((prev) =>
      prev.map((s) =>
        s.slug === activeShop.slug ? { ...s, pharmacist_photo_url: data.url } : s
      )
    );
    showToast("Pharmacist photo updated!");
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

  async function handleImportSpreadsheet() {
    if (!activeShop) return;
    if (!stockFile && !csvText.trim()) {
      showToast("Choose an Excel/CSV file or paste CSV rows first.", "err");
      return;
    }
    setSaving(true);
    try {
      let res: Response;
      if (stockFile) {
        const fd = new FormData();
        fd.append("file", stockFile);
        fd.append("mode", csvMode);
        res = await fetch(`/api/shops/${activeShop.slug}/import-csv`, {
          method: "POST",
          body: fd,
        });
      } else {
        res = await fetch(`/api/shops/${activeShop.slug}/import-csv`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csv: csvText, mode: csvMode }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Import failed.", "err");
        return;
      }
      setStockFile(null);
      setCsvText("");
      setShops((prev) =>
        prev.map((s) =>
          s.slug === activeShop.slug
            ? { ...s, stock_last_updated: data.stock_last_updated }
            : s
        )
      );
      void loadShopDetails(activeShop.slug);
      showToast(`Imported ${data.imported} medicines (${data.detectedFormat})!`);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddMedicine() {
    if (!activeShop || !newMed.brand.trim()) {
      showToast("Please enter a Brand Name.", "err");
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
      showToast("Medicine added!");
    }
  }

  async function handleCycleMedStatus(med: Medicine) {
    if (!activeShop) return;
    const next = NEXT_STATUS[med.status] || "Available";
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

  async function handleDeleteLead(id: string, storeName: string) {
    if (!window.confirm(`Delete onboarding lead "${storeName}"?`)) return;
    const res = await fetch(`/api/onboarding/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRequests((prev) => prev.filter((r) => r.id !== id));
      showToast(`Lead "${storeName}" deleted.`);
    } else {
      showToast("Failed to delete lead.", "err");
    }
  }

  async function copyDeliveryMessage() {
    if (!activeShop) return;
    const portalUrl = `${resolvedOrigin}/portal/${activeShop.slug}`;
    const msg = buildWhatsAppDeliveryMessage(activeShop, liveUrl, portalUrl);
    await navigator.clipboard.writeText(msg);
    showToast("WhatsApp delivery message copied!");
  }

  const activeTheme = activeShop ? getShopTheme(activeShop.template) : null;
  const retailPct = stats.total > 0 ? Math.round((stats.retail / stats.total) * 100) : 0;
  const hospitalPct = stats.total > 0 ? 100 - retailPct : 0;
  const circumference = 2 * Math.PI * 36;
  const retailDash = (retailPct / 100) * circumference;

  return (
    <div className="min-h-screen bg-slate-100/80 pb-16">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-[#0A2240] text-white border-b border-white/10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMainSection("dashboard")}
              className="flex items-center gap-2.5 text-left shrink-0"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="hidden sm:block">
                <div className="font-extrabold text-sm leading-tight">
                  MedVerify <span className="text-emerald-400">UP</span> Console
                </div>
                <div className="text-[10px] text-slate-300 flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  {backend === "supabase" ? (
                    <span className="text-emerald-300 font-semibold">
                      Supabase PostgreSQL Connected
                    </span>
                  ) : (
                    <span className="text-amber-300 font-semibold">
                      Local Demo Mode
                    </span>
                  )}
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMainSection("dashboard")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                mainSection === "dashboard"
                  ? "bg-white text-[#0A2240]"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setMainSection("manage")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                mainSection === "manage"
                  ? "bg-white text-[#0A2240]"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Manage Shop</span>
            </button>
            <button
              type="button"
              onClick={() => setMainSection("leads")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
                mainSection === "leads"
                  ? "bg-white text-[#0A2240]"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Leads</span>
              {stats.pendingLeads > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#0A2240] text-[10px] font-extrabold">
                  {stats.pendingLeads}
                </span>
              )}
            </button>
            <Link
              href="/admin/new"
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold shadow inline-flex items-center gap-1 transition"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden md:inline">New Shop</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* AUTOMATIC RENEWAL REMINDER BANNER (Shown on login whenever any shop is expired or due <= 30d) */}
        {stats.renewalAlerts.length > 0 && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 shadow-sm p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
                <BellRing className="w-4 h-4 text-amber-600" />
                Subscription Renewal Reminders ({stats.renewalAlerts.length})
              </div>
              <span className="text-[11px] font-semibold text-amber-800">
                Notify store owners on WhatsApp or pause expired websites
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {stats.renewalAlerts.slice(0, 6).map(({ shop, days }) => {
                const paused = isShopPaused(shop);
                return (
                  <div
                    key={shop.id}
                    className="bg-white rounded-xl border border-amber-200 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {shop.name}
                      </div>
                      <div
                        className={`text-[11px] font-bold mt-0.5 ${
                          days < 0 ? "text-rose-600" : "text-amber-700"
                        }`}
                      >
                        {paused
                          ? "PAUSED"
                          : days < 0
                            ? `Expired ${Math.abs(days)}d ago`
                            : days === 0
                              ? "Expires today"
                              : `Renews in ${days}d`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={buildOwnerRenewalWhatsApp(shop, days)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Send WhatsApp Renewal Reminder"
                        className="p-1.5 rounded-lg bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366]/25 transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleTogglePause(shop)}
                        title={paused ? "Resume website" : "Pause website"}
                        className={`p-1.5 rounded-lg transition ${
                          paused
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-rose-100 text-rose-700 hover:bg-rose-200"
                        }`}
                      >
                        {paused ? (
                          <PlayCircle className="w-4 h-4" />
                        ) : (
                          <PauseCircle className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0A2240] leading-none">
                {stats.total}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                Total Pharmacies
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0A2240] leading-none">
                {stats.total - stats.paused}
                <span className="text-xs font-semibold text-slate-400 ml-1.5">
                  ({stats.paused} paused)
                </span>
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                Active Websites
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0A2240] leading-none">
                {stats.dueSoon + stats.expired}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                On Renewal (≤30d)
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0A2240] leading-none">
                {stats.pendingLeads}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                Pending Leads
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            SECTION 1: OVERVIEW DASHBOARD (CHARTS + PHARMACIES TABLE)
        ============================================================= */}
        {mainSection === "dashboard" && (
          <div className="space-y-6">
            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Donut Chart: Retail vs Hospital */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-[#0A2240] mb-4">
                  Pharmacy Types
                </h2>
                <div className="flex items-center justify-center gap-6">
                  <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="36"
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="16"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="36"
                      fill="none"
                      stroke="#047857"
                      strokeWidth="16"
                      strokeDasharray={`${retailDash} ${circumference}`}
                    />
                  </svg>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-sm bg-emerald-700" />
                      <span className="font-semibold text-slate-700">
                        Retail: <strong>{stats.retail}</strong> ({retailPct}%)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-sm bg-sky-600" />
                      <span className="font-semibold text-slate-700">
                        Hospital: <strong>{stats.hospital}</strong> ({hospitalPct}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subscription Health Bars */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-[#0A2240] mb-4">
                  Subscription &amp; Renewal Status
                </h2>
                <div className="space-y-3 text-xs">
                  {[
                    ["Active Live", stats.healthyActive, "#047857"],
                    ["Renewal Due (≤ 30d)", stats.dueSoon, "#d97706"],
                    ["Expired", stats.expired, "#e11d48"],
                    ["Paused Websites", stats.paused, "#475569"],
                  ].map(([label, val, color]) => {
                    const count = Number(val);
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    return (
                      <div key={String(label)}>
                        <div className="flex justify-between font-semibold text-slate-700 mb-1">
                          <span>{label}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: String(color) }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Plan Tier Distribution */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-[#0A2240] mb-4">
                  Plan Tiers Breakdown
                </h2>
                <div className="space-y-3.5 text-xs">
                  {[
                    ["Retail Starter (₹2,999)", stats.byPlan.starter, "#10b981"],
                    ["Retail Auto-Sync (₹5,999)", stats.byPlan.autosync, "#0f766e"],
                    ["Hospital Enterprise (₹14,999)", stats.byPlan.enterprise, "#0A2240"],
                  ].map(([label, val, color]) => {
                    const count = Number(val);
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    return (
                      <div key={String(label)}>
                        <div className="flex justify-between font-semibold text-slate-700 mb-1">
                          <span>{label}</span>
                          <span>{count}</span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: String(color) }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Clean Pharmacies Directory Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/70">
                <div>
                  <h2 className="text-base font-extrabold text-[#0A2240]">
                    All Pharmacies ({directoryShops.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage, pause/resume websites, or remove stores in one click.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={dirSearch}
                      onChange={(e) => setDirSearch(e.target.value)}
                      placeholder="Search store name..."
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div className="inline-flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-bold">
                    {(
                      [
                        ["all", "All"],
                        ["active", "Live"],
                        ["renewal", "Renewal"],
                        ["paused", "Paused"],
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setDirFilter(k)}
                        className={`px-2.5 py-1 rounded-md transition ${
                          dirFilter === k
                            ? "bg-white text-[#0A2240] shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Date-Wise Subscription Filter Bar */}
              <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-bold text-slate-600 uppercase tracking-wide">
                  Renewal Date Filter:
                </span>
                <label className="inline-flex items-center gap-1.5 text-slate-600">
                  <span>From</span>
                  <input
                    type="date"
                    value={dirDateFrom}
                    onChange={(e) => setDirDateFrom(e.target.value)}
                    className="px-2 py-1 rounded-lg border border-slate-300 text-xs text-slate-800"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-slate-600">
                  <span>To</span>
                  <input
                    type="date"
                    value={dirDateTo}
                    onChange={(e) => setDirDateTo(e.target.value)}
                    className="px-2 py-1 rounded-lg border border-slate-300 text-xs text-slate-800"
                  />
                </label>
                <div className="flex items-center gap-1 ml-auto flex-wrap">
                  {[
                    ["Next 7d", 7],
                    ["Next 30d", 30],
                    ["Next 90d", 90],
                  ].map(([label, days]) => (
                    <button
                      key={String(label)}
                      type="button"
                      onClick={() => {
                        const today = new Date();
                        const end = new Date();
                        end.setDate(end.getDate() + Number(days));
                        setDirDateFrom(today.toISOString().slice(0, 10));
                        setDirDateTo(end.toISOString().slice(0, 10));
                      }}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 font-semibold transition"
                    >
                      {label}
                    </button>
                  ))}
                  {(dirDateFrom || dirDateTo) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDirDateFrom("");
                        setDirDateTo("");
                      }}
                      className="px-2 py-1 rounded-md bg-rose-50 text-rose-600 font-bold hover:bg-rose-100"
                    >
                      Clear Dates
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase bg-slate-50/40">
                      <th className="py-3 px-5">Pharmacy Name</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Theme</th>
                      <th className="py-3 px-3">Renewal</th>
                      <th className="py-3 px-3">Website Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {directoryShops.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-500">
                          No pharmacies match this filter.
                        </td>
                      </tr>
                    ) : (
                      directoryShops.map((s) => {
                        const paused = isShopPaused(s);
                        const days = daysUntilRenewal(s.renewal_date);
                        const th = getShopTheme(s.template);
                        return (
                          <tr key={s.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3.5 px-5">
                              <button
                                type="button"
                                onClick={() => openShopManager(s.slug, "overview")}
                                className="font-bold text-slate-900 hover:text-emerald-700 text-left text-sm"
                              >
                                {s.name}
                              </button>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {s.city} • /{s.slug}
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                  s.shop_type === "hospital"
                                    ? "bg-sky-100 text-sky-800"
                                    : "bg-emerald-100 text-emerald-800"
                                }`}
                              >
                                {s.shop_type}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                <span
                                  className="w-3 h-3 rounded-full border border-black/15"
                                  style={{ backgroundColor: th.swatchPrimary }}
                                />
                                {th.name}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <div className="font-semibold text-slate-800">
                                {formatIndianDate(s.renewal_date)}
                              </div>
                              <div
                                className={`text-[10px] font-bold ${
                                  days < 0
                                    ? "text-rose-600"
                                    : days <= 30
                                      ? "text-amber-700"
                                      : "text-emerald-700"
                                }`}
                              >
                                {days < 0
                                  ? `Expired ${Math.abs(days)}d ago`
                                  : `${days}d left`}
                              </div>
                            </td>
                            <td className="py-3.5 px-3">
                              {paused ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                                  <PauseCircle className="w-3 h-3" />
                                  PAUSED
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                  <CheckCircle2 className="w-3 h-3" />
                                  LIVE
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => openShopManager(s.slug, "overview")}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold"
                              >
                                Manage
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleTogglePause(s)}
                                className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 ${
                                  paused
                                    ? "bg-blue-600 hover:bg-blue-700 text-white"
                                    : "bg-amber-100 hover:bg-amber-200 text-amber-900"
                                }`}
                              >
                                {paused ? (
                                  <>
                                    <PlayCircle className="w-3.5 h-3.5" />
                                    Resume
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="w-3.5 h-3.5" />
                                    Pause
                                  </>
                                )}
                              </button>
                              <Link
                                href={`/${s.slug}`}
                                target="_blank"
                                className="px-2 py-1.5 rounded-lg bg-[#0A2240] hover:bg-slate-800 text-white font-bold inline-flex items-center"
                                title="Open live site"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => void handleDeleteShop(s)}
                                className="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold inline-flex items-center"
                                title="Delete pharmacy"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            SECTION 2: LEADS (With Contextual Approve/Archive + Delete!)
        ============================================================= */}
        {mainSection === "leads" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
              <h2 className="text-base font-extrabold text-[#0A2240]">
                Onboarding Form Submissions ({requests.length})
              </h2>
              <p className="text-xs text-slate-500">
                Approve, archive, or permanently delete pharmacy registration leads.
              </p>
            </div>
            {requests.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No onboarding requests yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase bg-slate-50/50">
                      <th className="py-3 px-5">Store &amp; Contact</th>
                      <th className="py-3 px-3">Licence / Pharmacist</th>
                      <th className="py-3 px-3">Type / Plan</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-slate-900">
                            {r.store_name}
                          </div>
                          <div className="text-slate-500">
                            {r.owner_name} • {r.phone}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-mono font-semibold">{r.form_20}</div>
                          <div className="text-slate-500">
                            {r.pharmacist_name} ({r.uppc_reg_no})
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-semibold capitalize">{r.shop_type}</div>
                          <div className="text-slate-500">
                            {PLAN_META[r.plan_tier]?.label || r.plan_tier}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold capitalize ${
                              r.status === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : r.status === "archived"
                                  ? "bg-slate-200 text-slate-600"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                          {r.status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateLeadStatus(r.id, "approved")}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold"
                            >
                              Approve
                            </button>
                          )}
                          {r.status !== "archived" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateLeadStatus(r.id, "archived")}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold"
                            >
                              Archive
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteLead(r.id, r.store_name)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            SECTION 3: SINGLE PHARMACY WORKSPACE (ONLY Selected Store Shown)
        ============================================================= */}
        {mainSection === "manage" && (
          <div className="space-y-5">
            {!activeShop ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
                <p className="text-sm text-slate-600">No pharmacy selected.</p>
                <Link
                  href="/admin/new"
                  className="inline-flex px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold"
                >
                  + Add First Pharmacy
                </Link>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setMainSection("dashboard")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-sm transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to All Pharmacies
                  </button>
                  <span className="text-xs font-semibold text-slate-500">
                    Viewing only: <strong className="text-slate-900">{activeShop.name}</strong>
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-sm shrink-0 font-extrabold"
                        style={{
                          backgroundColor: activeTheme?.swatchPrimary || "#047857",
                        }}
                      >
                        {activeShop.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h1 className="text-lg font-extrabold text-[#0A2240] truncate">
                          {activeShop.name}
                        </h1>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span className="font-mono">/{activeShop.slug}</span>
                          <span>•</span>
                          <span className="font-semibold text-slate-700">
                            {activeTheme?.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              isShopPaused(activeShop)
                                ? "bg-rose-100 text-rose-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isShopPaused(activeShop) ? "PAUSED" : "LIVE"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTogglePause(activeShop)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                          isShopPaused(activeShop)
                            ? "bg-blue-600 hover:bg-blue-700 text-white"
                            : "bg-amber-100 hover:bg-amber-200 text-amber-900"
                        }`}
                      >
                        {isShopPaused(activeShop) ? (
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
                        onClick={handleConfirmWeekly}
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5 transition"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Confirm Today
                      </button>
                      <Link
                        href={`/${activeShop.slug}`}
                        target="_blank"
                        className="px-3.5 py-2 rounded-xl bg-[#0A2240] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                      >
                        Open
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDeleteShop(activeShop)}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-bold inline-flex items-center gap-1 transition"
                        title="Delete pharmacy website"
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
                          onClick={() => setShopTab(id)}
                          className={`whitespace-nowrap px-4 py-3 text-xs font-bold border-b-2 transition inline-flex items-center gap-1.5 ${
                            shopTab === id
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

                  {/* OVERVIEW & QR */}
                  {shopTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                      <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                        {isShopPaused(activeShop) && (
                          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            Website is paused — visitors currently see the Renewal / Contact Support page.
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
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            Subdomain Format
                          </div>
                          <div className="text-xs font-mono text-slate-700 break-all mt-0.5">
                            {subdomainUrl}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase text-slate-500">
                              Owner PIN Portal
                            </div>
                            <div className="text-xs font-mono text-sky-700 truncate mt-0.5">
                              {resolvedOrigin}/portal/{activeShop.slug}
                            </div>
                          </div>
                          <Link
                            href={`/portal/${activeShop.slug}`}
                            target="_blank"
                            className="shrink-0 text-xs font-bold text-sky-700 hover:underline"
                          >
                            Open →
                          </Link>
                        </div>

                        <div className="flex flex-wrap gap-2.5 pt-2">
                          <button
                            type="button"
                            onClick={copyDeliveryMessage}
                            className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Copy className="w-4 h-4" />
                            Copy WhatsApp Message
                          </button>
                          <a
                            href={buildOwnerRenewalWhatsApp(
                              activeShop,
                              daysUntilRenewal(activeShop.renewal_date)
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-4 h-4 fill-current" />
                            Send Renewal Reminder
                          </a>
                        </div>

                        {/* Quick Date-Wise Subscription Extension Box */}
                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-extrabold text-[#0A2240] uppercase tracking-wide">
                              Set Subscription From Today
                            </span>
                            <span className="font-bold text-emerald-700">
                              Valid till {formatIndianDate(activeShop.renewal_date)} (
                              {daysUntilRenewal(activeShop.renewal_date)}d)
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              ["1 Month", 1],
                              ["3 Months", 3],
                              ["6 Months", 6],
                              ["1 Year", 12],
                              ["2 Years", 24],
                            ].map(([label, months]) => (
                              <button
                                key={String(label)}
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  void handleQuickExtendSubscription(
                                    activeShop,
                                    Number(months)
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              type="date"
                              value={ed.renewal_date}
                              onChange={(e) =>
                                setEd({ ...ed, renewal_date: e.target.value })
                              }
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                            />
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                void handleSaveDetails({
                                  renewal_date: ed.renewal_date,
                                })
                              }
                              className="px-3.5 py-1.5 rounded-lg bg-[#0A2240] hover:bg-slate-800 text-white text-xs font-bold transition"
                            >
                              Set Exact Expiry Date
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center flex flex-col items-center justify-between">
                        <h2 className="text-sm font-extrabold text-[#0A2240] uppercase tracking-wide">
                          Scannable Counter QR
                        </h2>
                        <div className="my-4 p-3 rounded-2xl bg-white border-2 border-slate-900 shadow-sm">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/qr?url=${encodeURIComponent(liveUrl)}&format=png`}
                            alt={`QR for ${activeShop.name}`}
                            className="w-40 h-40 block"
                          />
                        </div>
                        <div className="w-full flex flex-col gap-2">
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
                            download={`${activeShop.slug}-qr-only.png`}
                            className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Download className="w-4 h-4" />
                            Plain QR Only (PNG)
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STORE & COLOR THEME */}
                  {shopTab === "design" && (
                    <div className="space-y-5">
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                        <h2 className="text-base font-extrabold text-[#0A2240] flex items-center gap-2 mb-1">
                          <Palette className="w-4 h-4 text-emerald-700" />
                          Website Color Theme (Admin Only)
                        </h2>
                        <p className="text-xs text-slate-500 mb-4">
                          Click any color card below to apply immediately.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                          {THEME_LIST.map((theme) => {
                            const selected = ed.template === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  void handleSaveDetails({ template: theme.id })
                                }
                                className={`text-left p-3.5 rounded-2xl border-2 transition flex items-start gap-3 ${
                                  selected
                                    ? "border-emerald-600 bg-emerald-50/50 shadow-sm"
                                    : "border-slate-200 hover:border-slate-300 bg-white"
                                }`}
                              >
                                <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                                  <span
                                    className="w-8 h-5 rounded-md border border-black/10 block"
                                    style={{ backgroundColor: theme.swatchPrimary }}
                                  />
                                  <div className="flex gap-1">
                                    <span
                                      className="w-3.5 h-2 rounded-sm block"
                                      style={{ backgroundColor: theme.swatchSecondary }}
                                    />
                                    <span
                                      className="w-3.5 h-2 rounded-sm border border-slate-200 block"
                                      style={{ backgroundColor: theme.swatchBg }}
                                    />
                                  </div>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-bold text-xs text-slate-900">
                                      {theme.name}
                                    </span>
                                    {selected && (
                                      <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    {theme.subtitle}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                          <h2 className="text-base font-extrabold text-[#0A2240]">
                            Pharmacy, Licence &amp; Pharmacist Details
                          </h2>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDeleteShop(activeShop)}
                              className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete Website
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveDetails()}
                              disabled={saving}
                              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm"
                            >
                              {saving ? "Saving..." : "Save Changes"}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Store Name
                            </label>
                            <input
                              type="text"
                              value={ed.name}
                              onChange={(e) => setEd({ ...ed, name: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              City / District
                            </label>
                            <input
                              type="text"
                              value={ed.city}
                              onChange={(e) => setEd({ ...ed, city: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Shop Type
                            </label>
                            <select
                              value={ed.shop_type}
                              onChange={(e) =>
                                setEd({ ...ed, shop_type: e.target.value as ShopType })
                              }
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                            >
                              <option value="retail">Retail Medical Store</option>
                              <option value="hospital">Hospital Pharmacy (PTR/PTC)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Plan Tier
                            </label>
                            <select
                              value={ed.plan_tier}
                              onChange={(e) =>
                                setEd({ ...ed, plan_tier: e.target.value as PlanTier })
                              }
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                            >
                              <option value="starter">Retail Starter (₹2,999/yr)</option>
                              <option value="autosync">Retail Auto-Sync (₹5,999/yr)</option>
                              <option value="enterprise">Hospital Enterprise (₹14,999/yr)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Form 20
                            </label>
                            <input
                              type="text"
                              value={ed.form_20}
                              onChange={(e) => setEd({ ...ed, form_20: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Form 21
                            </label>
                            <input
                              type="text"
                              value={ed.form_21}
                              onChange={(e) => setEd({ ...ed, form_21: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Licence Holder Name
                            </label>
                            <input
                              type="text"
                              value={ed.owner_name}
                              onChange={(e) => setEd({ ...ed, owner_name: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Phone Number
                            </label>
                            <input
                              type="text"
                              value={ed.phone}
                              onChange={(e) => setEd({ ...ed, phone: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Timings
                            </label>
                            <input
                              type="text"
                              value={ed.timings}
                              onChange={(e) => setEd({ ...ed, timings: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Custom Domain (Optional)
                            </label>
                            <input
                              type="text"
                              value={ed.custom_domain}
                              onChange={(e) =>
                                setEd({ ...ed, custom_domain: e.target.value })
                              }
                              placeholder="sharmamedical.in"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Full Licensed Premises Address
                            </label>
                            <input
                              type="text"
                              value={ed.address}
                              onChange={(e) => setEd({ ...ed, address: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Pharmacist Name
                            </label>
                            <input
                              type="text"
                              value={ed.pharmacist_name}
                              onChange={(e) =>
                                setEd({ ...ed, pharmacist_name: e.target.value })
                              }
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs font-bold text-slate-600 mb-1">
                                Qualification
                              </label>
                              <input
                                type="text"
                                value={ed.pharmacist_qual}
                                onChange={(e) =>
                                  setEd({ ...ed, pharmacist_qual: e.target.value })
                                }
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-600 mb-1">
                                UPPC Reg No.
                              </label>
                              <input
                                type="text"
                                value={ed.uppc_reg_no}
                                onChange={(e) =>
                                  setEd({ ...ed, uppc_reg_no: e.target.value })
                                }
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Renewal Date &amp; Status
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="date"
                                value={ed.renewal_date}
                                onChange={(e) =>
                                  setEd({ ...ed, renewal_date: e.target.value })
                                }
                                className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                              />
                              <select
                                value={ed.subscription_status}
                                onChange={(e) =>
                                  setEd({
                                    ...ed,
                                    subscription_status: e.target.value as SubscriptionStatus,
                                  })
                                }
                                className="w-full px-2.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
                              >
                                <option value="active">Active</option>
                                <option value="grace">Grace (15d)</option>
                                <option value="suspended">Paused / Suspended</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                              Reset Owner PIN (optional)
                            </label>
                            <input
                              type="text"
                              value={ed.portal_pin}
                              onChange={(e) =>
                                setEd({ ...ed, portal_pin: e.target.value })
                              }
                              placeholder="Leave blank to keep existing"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                            />
                          </div>
                          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
                            <div className="flex items-center gap-3">
                              {activeShop.pharmacist_photo_url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={activeShop.pharmacist_photo_url}
                                  alt={activeShop.pharmacist_name}
                                  className="w-14 h-16 rounded-xl object-cover border border-slate-200"
                                />
                              )}
                              <div>
                                <div className="text-xs font-bold text-slate-700 mb-1">
                                  Pharmacist Passport Photo
                                </div>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={handlePhotoUpload}
                                  className="block text-xs text-slate-600 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 cursor-pointer"
                                />
                              </div>
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={ed.is_published}
                                onChange={(e) =>
                                  setEd({ ...ed, is_published: e.target.checked })
                                }
                                className="rounded border-slate-300 text-emerald-700 w-4 h-4"
                              />
                              Published Live
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* MEDICINES */}
                  {shopTab === "stock" && (
                    <div className="space-y-5">
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <h2 className="text-base font-extrabold text-[#0A2240] flex items-center gap-2">
                              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                              Excel / CSV Stock Importer
                            </h2>
                            <p className="text-xs text-slate-500">
                              Invalid or blank medicine status automatically displays as <strong>-</strong>.
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <a
                              href="/api/template?format=xlsx"
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Blank Excel
                            </a>
                            <a
                              href="/api/template?format=csv"
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Blank CSV
                            </a>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                          <label className="flex-1 flex items-center justify-between gap-3 p-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 cursor-pointer">
                            <span className="text-xs font-semibold text-slate-700 truncate">
                              {stockFile
                                ? `Selected: ${stockFile.name}`
                                : "Click to select Excel (.xlsx / .xls) or CSV file"}
                            </span>
                            <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                            <input
                              type="file"
                              accept=".xlsx,.xls,.csv"
                              onChange={(e) =>
                                setStockFile(e.target.files?.[0] || null)
                              }
                              className="hidden"
                            />
                          </label>
                          <select
                            value={csvMode}
                            onChange={(e) =>
                              setCsvMode(e.target.value as "replace" | "append")
                            }
                            className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                          >
                            <option value="replace">
                              Replace old list (upload fresh stock)
                            </option>
                            <option value="append">
                              Add to existing list (keep old items)
                            </option>
                          </select>
                        </div>

                        <textarea
                          rows={2}
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                          placeholder="Or paste CSV rows here (Brand,Generic,Manufacturer,PTR,PTC,MRP,Status)..."
                          className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono"
                        />

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleImportSpreadsheet}
                            disabled={saving}
                            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5"
                          >
                            <Upload className="w-4 h-4" />
                            Import &amp; Publish Stock
                          </button>
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <h2 className="text-base font-extrabold text-[#0A2240]">
                            Medicine Directory ({medicines.length})
                          </h2>
                          <input
                            type="text"
                            value={stockSearch}
                            onChange={(e) => setStockSearch(e.target.value)}
                            placeholder="Filter medicines..."
                            className="w-full sm:w-64 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <input
                            type="text"
                            placeholder="Brand Name*"
                            value={newMed.brand}
                            onChange={(e) =>
                              setNewMed({ ...newMed, brand: e.target.value })
                            }
                            className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Generic Salt"
                            value={newMed.generic_salt}
                            onChange={(e) =>
                              setNewMed({ ...newMed, generic_salt: e.target.value })
                            }
                            className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Manufacturer"
                            value={newMed.manufacturer}
                            onChange={(e) =>
                              setNewMed({ ...newMed, manufacturer: e.target.value })
                            }
                            className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="number"
                            placeholder="MRP ₹"
                            step="0.01"
                            value={newMed.mrp}
                            onChange={(e) =>
                              setNewMed({ ...newMed, mrp: e.target.value })
                            }
                            className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="number"
                            placeholder="PTR ₹"
                            step="0.01"
                            value={newMed.ptr}
                            onChange={(e) =>
                              setNewMed({ ...newMed, ptr: e.target.value })
                            }
                            className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="number"
                            placeholder="PTC ₹"
                            step="0.01"
                            value={newMed.ptc}
                            onChange={(e) =>
                              setNewMed({ ...newMed, ptc: e.target.value })
                            }
                            className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <select
                            value={newMed.status}
                            onChange={(e) =>
                              setNewMed({
                                ...newMed,
                                status: e.target.value as MedicineStatus,
                              })
                            }
                            className="col-span-1 sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                          >
                            <option value="Available">Available</option>
                            <option value="Low Stock">Low Stock</option>
                            <option value="Out of Stock">Out of Stock</option>
                            <option value="-">- (Not specified)</option>
                          </select>
                          <button
                            type="button"
                            onClick={handleAddMedicine}
                            className="col-span-1 sm:col-span-2 py-2 px-3 rounded-lg bg-[#0A2240] text-white text-xs font-bold"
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
                                <th className="py-2.5 px-2">Status</th>
                                <th className="py-2.5 pl-2 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredMedicines.map((m) => {
                                const badgeColor =
                                  m.status === "Available"
                                    ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                    : m.status === "Low Stock"
                                      ? "bg-amber-100 text-amber-800 border-amber-200"
                                      : m.status === "Out of Stock"
                                        ? "bg-rose-100 text-rose-800 border-rose-200"
                                        : "bg-slate-100 text-slate-600 border-slate-300";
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
                                    <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                                      ₹{Number(m.ptr).toFixed(0)} / ₹
                                      {Number(m.ptc).toFixed(0)} / ₹
                                      {Number(m.mrp).toFixed(0)}
                                    </td>
                                    <td className="py-2.5 px-2">
                                      <button
                                        type="button"
                                        onClick={() => handleCycleMedStatus(m)}
                                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border min-w-[2.5rem] ${badgeColor}`}
                                      >
                                        {m.status}
                                      </button>
                                    </td>
                                    <td className="py-2.5 pl-2 text-right">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMed(m.id)}
                                        className="text-rose-600 hover:underline font-semibold"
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
                    </div>
                  )}

                  {/* AUDIT LOGS */}
                  {shopTab === "audit" && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h2 className="text-base font-extrabold text-[#0A2240] flex items-center gap-2">
                          <History className="w-4 h-4 text-emerald-700" />
                          Compliance Audit Logs
                        </h2>
                        <a
                          href={`/api/shops/${activeShop.slug}/audit-logs?format=csv`}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Export CSV Proof
                        </a>
                      </div>
                      <div className="divide-y divide-slate-100 text-xs">
                        {auditLogs.map((l) => (
                          <div
                            key={l.id}
                            className="py-3 flex items-start justify-between gap-3"
                          >
                            <div>
                              <div className="font-bold text-slate-900">
                                {l.summary}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {l.performed_by} •{" "}
                                <code className="bg-slate-100 px-1.5 py-0.5 rounded">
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
                  )}
                </>
              )}
          </div>
        )}
      </div>

      {/* Add New Pharmacy Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateShopSubmit}
            className="bg-white rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 my-auto"
          >
            <div className="px-6 py-4 bg-[#0A2240] text-white flex items-center justify-between">
              <h2 className="text-base font-extrabold">Add New Pharmacy</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <input
                required
                placeholder="Store Name *"
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm({ ...createForm, name: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="City / District *"
                value={createForm.city}
                onChange={(e) =>
                  setCreateForm({ ...createForm, city: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={createForm.shop_type}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    shop_type: e.target.value as ShopType,
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
              >
                <option value="retail">Retail Medical Store</option>
                <option value="hospital">Hospital Pharmacy (PTR/PTC)</option>
              </select>
              <select
                value={createForm.template}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    template: e.target.value as ShopTemplate,
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
              >
                {THEME_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    Theme: {t.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Form 20 Licence *"
                value={createForm.form_20}
                onChange={(e) =>
                  setCreateForm({ ...createForm, form_20: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Form 21 Licence *"
                value={createForm.form_21}
                onChange={(e) =>
                  setCreateForm({ ...createForm, form_21: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Owner / Licence Holder *"
                value={createForm.owner_name}
                onChange={(e) =>
                  setCreateForm({ ...createForm, owner_name: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Phone Number *"
                value={createForm.phone}
                onChange={(e) =>
                  setCreateForm({ ...createForm, phone: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Pharmacist Name *"
                value={createForm.pharmacist_name}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    pharmacist_name: e.target.value,
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="UPPC Reg. No. *"
                value={createForm.uppc_reg_no}
                onChange={(e) =>
                  setCreateForm({ ...createForm, uppc_reg_no: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Full Licensed Premises Address *"
                value={createForm.address}
                onChange={(e) =>
                  setCreateForm({ ...createForm, address: e.target.value })
                }
                className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-300"
              />
              <div className="sm:col-span-2 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">
                    Subscription Validity / Expiry Date
                  </span>
                  <div className="flex gap-1">
                    {[
                      ["1M", 1],
                      ["3M", 3],
                      ["6M", 6],
                      ["1Y", 12],
                    ].map(([lbl, mo]) => (
                      <button
                        key={String(lbl)}
                        type="button"
                        onClick={() =>
                          setCreateForm({
                            ...createForm,
                            renewal_date: dateFromTodayMonths(Number(mo)),
                          })
                        }
                        className="px-2 py-1 rounded-md bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-bold"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  value={createForm.renewal_date}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, renewal_date: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow"
              >
                {saving ? "Creating..." : "Create Live Website"}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeShop && (
        <QrPosterModal
          open={qrOpen}
          onClose={() => setQrOpen(false)}
          shopName={activeShop.name}
          shopSlug={activeShop.slug}
          form20={activeShop.form_20}
          form21={activeShop.form_21}
          liveUrl={liveUrl}
          displayUrl={liveUrl}
          template={activeShop.template}
        />
      )}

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
    </div>
  );
}
