"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  QrCode,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { formatIndianDate } from "@/lib/defaults";
import { getDict } from "@/lib/i18n";
import type { Lang, Medicine, PublicShop, ShopTemplate, ShopType } from "@/lib/types";
import { QrPosterModal } from "./QrPosterModal";

interface ShopPortalViewProps {
  shop: PublicShop;
  initialMedicines: Medicine[];
  liveUrl: string;
  subdomainUrl: string;
  showControlBar?: boolean;
}

export function ShopPortalView({
  shop,
  initialMedicines,
  liveUrl,
  subdomainUrl,
  showControlBar = false,
}: ShopPortalViewProps) {
  const [lang, setLang] = useState<Lang>("en");
  const [template, setTemplate] = useState<ShopTemplate>(shop.template);
  const [mode, setMode] = useState<ShopType>(shop.shop_type);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [qrOpen, setQrOpen] = useState(false);

  const t = getDict(lang);
  const isHospital = mode === "hospital";

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialMedicines.filter((m) => {
      const matchStatus = statusFilter === "all" || m.status === statusFilter;
      const matchQuery =
        !q ||
        m.brand.toLowerCase().includes(q) ||
        m.generic_salt.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [initialMedicines, search, statusFilter]);

  let wrapperClass =
    "rounded-3xl overflow-hidden border shadow-lg bg-white border-slate-200";
  let headerClass =
    "bg-gradient-to-r from-emerald-800 to-emerald-700 text-white p-6 sm:p-8";
  let badgeClass = "bg-white/15 text-emerald-50 border border-white/25";
  let cardClass = "bg-white rounded-2xl border border-slate-200 p-5 shadow-sm";
  let accentText = "text-emerald-700";

  if (template === "navy") {
    wrapperClass =
      "rounded-2xl overflow-hidden border-2 shadow-lg bg-slate-50 border-slate-300";
    headerClass =
      "bg-slate-900 text-white p-6 sm:p-8 border-b-4 border-sky-500";
    badgeClass = "bg-sky-500/20 text-sky-200 border border-sky-400/30";
    cardClass = "bg-white rounded-xl border border-slate-300 p-5 shadow-sm";
    accentText = "text-slate-900";
  } else if (template === "minimal") {
    wrapperClass =
      "rounded-xl overflow-hidden border-2 bg-white border-slate-900";
    headerClass =
      "bg-white text-slate-900 p-5 sm:p-6 border-b-2 border-slate-900";
    badgeClass = "bg-slate-100 text-slate-800 border border-slate-300";
    cardClass = "bg-white rounded-lg border border-slate-300 p-4";
    accentText = "text-slate-900";
  }

  function renderStatusBadge(status: Medicine["status"]) {
    if (status === "Available") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          {t.statusAvailable}
        </span>
      );
    }
    if (status === "Low Stock") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          {t.statusLow}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
        {t.statusOut}
      </span>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Compact Sticky Top Bar (Language + Counter QR + Optional Preview Switchers) */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-emerald-700 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              MedVerify UP
            </Link>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden sm:inline text-xs font-mono text-slate-500">
              /{shop.slug}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showControlBar && (
              <>
                <div className="hidden md:inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-[11px]">
                  {(
                    [
                      ["emerald", "Emerald"],
                      ["navy", "Navy"],
                      ["minimal", "4G Minimal"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTemplate(val)}
                      className={`px-2 py-1 rounded-md font-semibold transition ${
                        template === val
                          ? "bg-white text-emerald-800 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="hidden sm:inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setMode("retail")}
                    className={`px-2 py-1 rounded-md font-semibold transition ${
                      mode === "retail"
                        ? "bg-white text-emerald-800 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Retail
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("hospital")}
                    className={`px-2 py-1 rounded-md font-semibold transition ${
                      mode === "hospital"
                        ? "bg-white text-emerald-800 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Hospital PTR/PTC
                  </button>
                </div>
              </>
            )}

            {/* Hindi / English Toggle */}
            <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  lang === "en"
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  lang === "hi"
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                हिन्दी
              </button>
            </div>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.counterQrBtn}</span>
              <span className="sm:hidden">QR</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Dynamic Portal Card */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8">
        <div className={wrapperClass}>
          {/* 1. Header */}
          <div className={headerClass}>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${badgeClass} mb-3`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.verifiedBadge}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  {shop.name}
                </h1>
                <div
                  className={`mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm ${
                    template === "minimal" ? "text-slate-600" : "text-white/85"
                  }`}
                >
                  <span>
                    <strong>{t.timings}:</strong> {shop.timings}
                  </span>
                  <a
                    href={`tel:${shop.phone}`}
                    className="underline font-semibold hover:opacity-80"
                  >
                    {t.callStore}: {shop.phone}
                  </a>
                </div>
              </div>

              <div className="shrink-0">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  {t.stockUpdated}: {formatIndianDate(shop.stock_last_updated)}
                </div>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-8 space-y-6">
            {/* 2. Licence & Pharmacist 2-column grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Drug Licence Card */}
              <div className={cardClass}>
                <h2
                  className={`text-sm font-bold uppercase tracking-wider ${accentText} mb-3 flex items-center gap-2`}
                >
                  <FileText className="w-4 h-4" />
                  {t.licenceCardTitle}
                </h2>
                <div className="space-y-2.5 text-sm">
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {t.form20}
                      </div>
                      <div className="font-mono font-bold text-slate-900 text-xs sm:text-sm select-all break-all">
                        {shop.form_20}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {t.form21}
                      </div>
                      <div className="font-mono font-bold text-slate-900 text-xs sm:text-sm select-all break-all">
                        {shop.form_21}
                      </div>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500">
                      {t.licenceHolder}:
                    </span>
                    <div className="font-semibold text-slate-900">
                      {shop.owner_name}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500">
                      {t.premisesAddress}:
                    </span>
                    <div className="text-slate-700 text-xs sm:text-sm leading-relaxed">
                      {shop.address}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pharmacist Card */}
              <div className={cardClass}>
                <h2
                  className={`text-sm font-bold uppercase tracking-wider ${accentText} mb-3 flex items-center gap-2`}
                >
                  <UserCheck className="w-4 h-4" />
                  {t.pharmacistCardTitle}
                </h2>
                <div className="flex items-start gap-4">
                  {shop.pharmacist_photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={shop.pharmacist_photo_url}
                      alt={shop.pharmacist_name}
                      className="w-20 h-24 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-24 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <UserCheck className="w-10 h-10" />
                    </div>
                  )}
                  <div className="space-y-2 text-sm flex-1">
                    <div>
                      <div className="text-xs font-semibold text-slate-500">
                        {t.pharmacistName}
                      </div>
                      <div className="font-bold text-slate-900 text-base">
                        {shop.pharmacist_name}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          {t.qualification}
                        </div>
                        <div className="font-semibold text-slate-800">
                          {shop.pharmacist_qual}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          {t.uppcReg}
                        </div>
                        <div className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block text-xs">
                          {shop.uppc_reg_no}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Searchable Medicine Stock Directory */}
            <div className={cardClass}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t.stockDirTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHospital ? t.stockDirSubHospital : t.stockDirSubRetail}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 self-start">
                  {filteredMedicines.length} {t.showingCount}
                </span>
              </div>

              {isHospital && (
                <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900">
                  {t.ptrLegend}
                </div>
              )}

              {/* Search & Status Filters */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {(
                    [
                      ["all", t.filterAll],
                      ["Available", t.statusAvailable],
                      ["Low Stock", t.statusLow],
                      ["Out of Stock", t.statusOut],
                    ] as const
                  ).map(([val, label]) => {
                    const active = statusFilter === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setStatusFilter(val)}
                        className={`whitespace-nowrap px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                          active
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  {t.noResults}
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-2.5 pr-3">{t.colBrand}</th>
                          <th className="py-2.5 px-2">{t.colMfg}</th>
                          {isHospital && (
                            <>
                              <th className="py-2.5 px-2">{t.colPtr}</th>
                              <th className="py-2.5 px-2">{t.colPtc}</th>
                            </>
                          )}
                          <th className="py-2.5 px-2">{t.colMrp}</th>
                          <th className="py-2.5 pl-2 text-right">{t.colStatus}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredMedicines.map((m) => (
                          <tr key={m.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 pr-3">
                              <div className="font-bold text-slate-900 text-sm">
                                {m.brand}
                              </div>
                              <div className="text-xs text-slate-500">
                                {m.generic_salt}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-xs text-slate-700">
                              {m.manufacturer}
                            </td>
                            {isHospital && (
                              <>
                                <td className="py-3 px-2 text-xs font-semibold text-slate-700">
                                  ₹{Number(m.ptr).toFixed(2)}
                                </td>
                                <td className="py-3 px-2 text-xs font-bold text-emerald-800">
                                  ₹{Number(m.ptc).toFixed(2)}
                                </td>
                              </>
                            )}
                            <td className="py-3 px-2 text-xs font-semibold text-slate-700">
                              ₹{Number(m.mrp).toFixed(2)}
                            </td>
                            <td className="py-3 pl-2 text-right">
                              {renderStatusBadge(m.status)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Cards */}
                  <div className="md:hidden space-y-2.5">
                    {filteredMedicines.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 text-sm">
                              {m.brand}
                            </div>
                            <div className="text-xs text-slate-500">
                              {m.generic_salt}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {m.manufacturer}
                            </div>
                          </div>
                          <div className="shrink-0">
                            {renderStatusBadge(m.status)}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-slate-200/70 text-xs">
                          {isHospital && (
                            <>
                              <span className="text-slate-600">
                                <strong>PTR:</strong> ₹{Number(m.ptr).toFixed(2)}
                              </span>
                              <span className="text-emerald-800">
                                <strong>PTC:</strong> ₹{Number(m.ptc).toFixed(2)}
                              </span>
                            </>
                          )}
                          <span className="text-slate-700">
                            <strong>MRP:</strong> ₹{Number(m.mrp).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Strict Public Disclosure Footer */}
          <div className="bg-slate-100 border-t border-slate-200 px-6 py-4 text-center space-y-1">
            <p className="text-xs font-medium text-slate-600">
              {t.footerNotice}
            </p>
            <p className="text-[11px] text-slate-400">
              Published for public transparency under UP FSDA guidelines • Not an
              e-pharmacy •{" "}
              <Link
                href={`/portal/${shop.slug}`}
                className="underline hover:text-slate-600"
              >
                Store Owner Weekly Update
              </Link>
            </p>
          </div>
        </div>
      </div>

      <QrPosterModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shopName={shop.name}
        form20={shop.form_20}
        form21={shop.form_21}
        liveUrl={liveUrl}
        displayUrl={subdomainUrl}
      />
    </div>
  );
}
