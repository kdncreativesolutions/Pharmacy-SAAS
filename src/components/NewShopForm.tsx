"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Palette,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { THEME_LIST } from "@/lib/themes";
import type { PlanTier, ShopTemplate, ShopType } from "@/lib/types";

function dateFromTodayMonths(months: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setMonth(d.getMonth() + months);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function NewShopForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    city: "Lucknow",
    shop_type: "retail" as ShopType,
    template: "emerald" as ShopTemplate,
    plan_tier: "starter" as PlanTier,
    phone: "",
    form_20: "",
    form_21: "",
    owner_name: "",
    pharmacist_name: "",
    pharmacist_qual: "B.Pharm",
    uppc_reg_no: "",
    address: "",
    timings: "9:00 AM – 10:00 PM",
    renewal_date: dateFromTodayMonths(12),
    portal_pin: "1234",
  });
  const [stockFile, setStockFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Automatic 15-minute idle session logout
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        router.push("/admin/login?reason=timeout");
        router.refresh();
      }, 15 * 60 * 1000);
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (
      !form.name.trim() ||
      !form.form_20.trim() ||
      !form.form_21.trim() ||
      !form.owner_name.trim() ||
      !form.phone.trim() ||
      !form.pharmacist_name.trim() ||
      !form.uppc_reg_no.trim() ||
      !form.address.trim()
    ) {
      setError("Please fill in all required (*) pharmacy fields.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create pharmacy.");
        return;
      }

      // Optional Excel / CSV medicine upload right after creation
      if (stockFile && data.shop?.slug) {
        const fd = new FormData();
        fd.append("file", stockFile);
        fd.append("mode", "replace");
        await fetch(`/api/shops/${data.shop.slug}/import-csv`, {
          method: "POST",
          body: fd,
        });
      }

      router.push(`/admin?created=${encodeURIComponent(data.shop.slug)}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100/80 pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0A2240] text-white border-b border-white/10 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Admin
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-sm hidden sm:inline">
                Add New Pharmacy
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden"
        >
          <div className="px-6 sm:px-8 py-6 bg-gradient-to-r from-[#0A2240] to-emerald-800 text-white">
            <h1 className="text-xl sm:text-2xl font-extrabold">
              Create New Pharmacy Website
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              Enter store, licence, pharmacist, color theme, and subscription details to publish immediately.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-7">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* 1. Store & Licence */}
            <div>
              <h2 className="text-sm font-extrabold text-[#0A2240] uppercase tracking-wide mb-4 pb-2 border-b border-slate-100">
                1. Pharmacy &amp; Licence Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Store / Hospital Pharmacy Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Sharma Medical Store"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    City / District *
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Shop Type
                  </label>
                  <select
                    value={form.shop_type}
                    onChange={(e) =>
                      setForm({ ...form, shop_type: e.target.value as ShopType })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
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
                    value={form.plan_tier}
                    onChange={(e) =>
                      setForm({ ...form, plan_tier: e.target.value as PlanTier })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="starter">Retail Starter (₹2,999 / yr)</option>
                    <option value="autosync">Retail Auto-Sync (₹5,999 / yr)</option>
                    <option value="enterprise">Hospital Enterprise (₹14,999 / yr)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Drug Licence Form 20 *
                  </label>
                  <input
                    type="text"
                    value={form.form_20}
                    onChange={(e) => setForm({ ...form, form_20: e.target.value })}
                    placeholder="UP32/20/2026/000001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Drug Licence Form 21 *
                  </label>
                  <input
                    type="text"
                    value={form.form_21}
                    onChange={(e) => setForm({ ...form, form_21: e.target.value })}
                    placeholder="UP32/21/2026/000002"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Owner / Licence Holder Name *
                  </label>
                  <input
                    type="text"
                    value={form.owner_name}
                    onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98390 12345"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Store Timings
                  </label>
                  <input
                    type="text"
                    value={form.timings}
                    onChange={(e) => setForm({ ...form, timings: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Owner Portal PIN (4 digits)
                  </label>
                  <input
                    type="text"
                    value={form.portal_pin}
                    onChange={(e) => setForm({ ...form, portal_pin: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Full Licensed Premises Address *
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Shop No. 12, Main Market, Lucknow, UP - 226001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 2. Pharmacist */}
            <div>
              <h2 className="text-sm font-extrabold text-[#0A2240] uppercase tracking-wide mb-4 pb-2 border-b border-slate-100">
                2. Registered Pharmacist
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Pharmacist Name *
                  </label>
                  <input
                    type="text"
                    value={form.pharmacist_name}
                    onChange={(e) =>
                      setForm({ ...form, pharmacist_name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    value={form.pharmacist_qual}
                    onChange={(e) =>
                      setForm({ ...form, pharmacist_qual: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    UPPC Reg. No. *
                  </label>
                  <input
                    type="text"
                    value={form.uppc_reg_no}
                    onChange={(e) =>
                      setForm({ ...form, uppc_reg_no: e.target.value })
                    }
                    placeholder="UPPC-12345"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* 3. Color Theme */}
            <div>
              <h2 className="text-sm font-extrabold text-[#0A2240] uppercase tracking-wide mb-3 pb-2 border-b border-slate-100 flex items-center gap-2">
                <Palette className="w-4 h-4 text-emerald-700" />
                3. Select Website Color Theme
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {THEME_LIST.map((theme) => {
                  const selected = form.template === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setForm({ ...form, template: theme.id })}
                      className={`text-left p-3.5 rounded-2xl border-2 transition flex items-start gap-3 ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/50 shadow-sm"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg shrink-0 border border-black/10"
                        style={{ backgroundColor: theme.swatchPrimary }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900">
                            {theme.name}
                          </span>
                          {selected && <Check className="w-4 h-4 text-emerald-700" />}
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

            {/* 4. Subscription From Today */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#0A2240] uppercase tracking-wide">
                  4. Subscription Expiry (Calculated From Today)
                </span>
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
                      onClick={() =>
                        setForm({
                          ...form,
                          renewal_date: dateFromTodayMonths(Number(mo)),
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-bold"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="date"
                value={form.renewal_date}
                onChange={(e) =>
                  setForm({ ...form, renewal_date: e.target.value })
                }
                className="w-full sm:w-64 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              />
            </div>

            {/* 5. Optional Medicine Upload */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A2240] uppercase tracking-wide">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  5. Upload Medicine Stock (Optional)
                </div>
                <div className="flex gap-2">
                  <a
                    href="/api/template?format=xlsx"
                    className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Blank Excel
                  </a>
                  <a
                    href="/api/template?format=csv"
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Blank CSV
                  </a>
                </div>
              </div>
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border-2 border-dashed border-slate-300 bg-white cursor-pointer hover:border-emerald-500 transition">
                <span className="text-xs font-semibold text-slate-700 truncate">
                  {stockFile
                    ? `Selected: ${stockFile.name}`
                    : "Click to upload Excel (.xlsx/.xls) or CSV file"}
                </span>
                <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => setStockFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
            <Link
              href="/admin"
              className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm shadow inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Live Pharmacy Website
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
