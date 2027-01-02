"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Lock,
  MapPin,
  Phone,
  Pill,
  QrCode,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { formatIndianDate, getPlanFeatures } from "@/lib/defaults";
import { getDict } from "@/lib/i18n";
import { getShopTheme } from "@/lib/themes";
import type { Lang, Medicine, PublicShop } from "@/lib/types";
import { QrPosterModal } from "./QrPosterModal";

interface ShopPortalViewProps {
  shop: PublicShop;
  initialMedicines: Medicine[];
  liveUrl: string;
  displayUrl?: string;
}

export function ShopPortalView({
  shop,
  initialMedicines,
  liveUrl,
  displayUrl,
}: ShopPortalViewProps) {
  const [lang, setLang] = useState<Lang>("en");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [qrOpen, setQrOpen] = useState(false);
  const stockSectionRef = useRef<HTMLDivElement | null>(null);

  const t = getDict(lang);
  // Color theme is strictly controlled from the Master Admin Panel (never exposed to public)
  const theme = getShopTheme(shop.template);
  const features = getPlanFeatures(shop.plan_tier);
  // Show full Manufacturer + PTR + PTC columns on Hospital Enterprise tier
  const isHospital = features.fullPtrPtc || shop.shop_type === "hospital";
  const showHindiToggle = features.bilingualToggle;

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

  const totalItems = filteredMedicines.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalItems);
  const paginatedMedicines = useMemo(
    () => filteredMedicines.slice(startIdx, startIdx + pageSize),
    [filteredMedicines, startIdx, pageSize]
  );

  const visiblePageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | "ellipsis")[] = [1];
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    if (start > 2) pages.push("ellipsis");
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < totalPages - 1) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  function goToPage(page: number) {
    const next = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(next);
    stockSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderStatusBadge(status: Medicine["status"]) {
    if (status === "Available") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          {t.statusAvailable}
        </span>
      );
    }
    if (status === "Low Stock") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          {t.statusLow}
        </span>
      );
    }
    if (status === "Out of Stock") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
          {t.statusOut}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200 min-w-[2.5rem]">
        -
      </span>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col ${theme.pageBg}`}
      style={{ backgroundColor: theme.swatchBg }}
    >
      {/* Clean Minimal Top Bar (Store Name + Language Toggle + Counter QR ONLY — no theme controls) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg text-white flex items-center justify-center shrink-0 ${theme.accentBg}`}
              style={{ backgroundColor: theme.swatchPrimary, color: "#ffffff" }}
            >
              <Pill className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm truncate">
              {shop.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Hindi / English Switcher (Enabled on Retail Auto-Sync & Hospital Enterprise) */}
            {showHindiToggle && (
              <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  style={
                    lang === "en"
                      ? { backgroundColor: theme.swatchPrimary, color: "#ffffff" }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    lang === "en"
                      ? `${theme.accentBg} text-white shadow-sm`
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("hi")}
                  style={
                    lang === "hi"
                      ? { backgroundColor: theme.swatchPrimary, color: "#ffffff" }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    lang === "hi"
                      ? `${theme.accentBg} text-white shadow-sm`
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            )}

            {features.excelUpload && (
              <Link
                href={`/portal/${shop.slug}`}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
                title="Pharmacy Owner Login"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Owner Login</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              style={{ backgroundColor: theme.swatchPrimary, color: "#ffffff" }}
              className={`px-3 py-1.5 rounded-lg text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition ${theme.accentBg} ${theme.accentHover}`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.counterQrBtn}</span>
              <span className="sm:hidden">QR</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        <div className={`overflow-hidden border ${theme.wrapper}`}>
          {/* Hero Store Banner */}
          <div
            className={`p-5 sm:p-8 ${theme.header}`}
            style={{
              background: theme.headerBgStyle,
              color: theme.headerTextStyle,
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-2.5">
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${theme.badge}`}
                  style={
                    theme.minimalHeader
                      ? { backgroundColor: "#f1f5f9", color: "#0f172a", borderColor: "#cbd5e1" }
                      : { backgroundColor: "rgba(255,255,255,0.16)", color: "#ffffff", borderColor: "rgba(255,255,255,0.3)" }
                  }
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.verifiedBadge}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  {shop.name}
                </h1>
                <p
                  className={`text-xs sm:text-sm flex items-start gap-1.5 max-w-xl ${theme.headerMuted}`}
                  style={{ color: theme.headerMutedStyle }}
                >
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{shop.address}</span>
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border ${theme.badge}`}
                    style={
                      theme.minimalHeader
                        ? { backgroundColor: "#f1f5f9", color: "#0f172a", borderColor: "#cbd5e1" }
                        : { backgroundColor: "rgba(255,255,255,0.15)", color: "#ffffff", borderColor: "rgba(255,255,255,0.28)" }
                    }
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {shop.timings}
                  </span>
                  <a
                    href={`tel:${shop.phone}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition hover:opacity-90 ${theme.badge}`}
                    style={
                      theme.minimalHeader
                        ? { backgroundColor: "#f1f5f9", color: "#0f172a", borderColor: "#cbd5e1" }
                        : { backgroundColor: "rgba(255,255,255,0.15)", color: "#ffffff", borderColor: "rgba(255,255,255,0.28)" }
                    }
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {shop.phone}
                  </a>
                </div>
              </div>

              <div className="shrink-0">
                <div
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold shadow-sm ${theme.dateBadge}`}
                  style={{
                    backgroundColor: theme.dateBadgeBg,
                    color: theme.dateBadgeText,
                    borderColor: "rgba(0,0,0,0.08)",
                  }}
                >
                  <span className="w-2 h-2 rounded-full bg-current opacity-80" />
                  {t.stockUpdated}: {formatIndianDate(shop.stock_last_updated)}
                </div>
              </div>
            </div>
          </div>

          {/* Body Sections */}
          <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
            {/* Licence + Pharmacist 2-Column Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {/* Drug Licence Card */}
              <div className={`border p-4 sm:p-5 flex flex-col ${theme.card}`}>
                <h2
                  className={`text-xs font-bold uppercase tracking-wider mb-3.5 flex items-center gap-2 ${theme.accentText}`}
                  style={{ color: theme.swatchPrimary }}
                >
                  <FileText className="w-4 h-4" />
                  {t.licenceCardTitle}
                </h2>
                <div className="space-y-3 text-sm flex-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        {t.form20}
                      </div>
                      <div className="font-mono font-bold text-slate-900 text-xs sm:text-sm select-all break-all mt-0.5">
                        {shop.form_20}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        {t.form21}
                      </div>
                      <div className="font-mono font-bold text-slate-900 text-xs sm:text-sm select-all break-all mt-0.5">
                        {shop.form_21}
                      </div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      {t.licenceHolder}
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {shop.owner_name}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      {t.premisesAddress}
                    </div>
                    <div className="text-slate-700 text-xs sm:text-sm leading-relaxed mt-0.5">
                      {shop.address}
                    </div>
                  </div>
                </div>
              </div>

              {/* Registered Pharmacist Card */}
              <div className={`border p-4 sm:p-5 flex flex-col ${theme.card}`}>
                <h2
                  className={`text-xs font-bold uppercase tracking-wider mb-3.5 flex items-center gap-2 ${theme.accentText}`}
                  style={{ color: theme.swatchPrimary }}
                >
                  <UserCheck className="w-4 h-4" />
                  {t.pharmacistCardTitle}
                </h2>
                <div className="flex flex-col sm:flex-row items-center sm:items-stretch gap-4 flex-1">
                  {/* Passport Photo Frame */}
                  <div className="shrink-0">
                    {shop.pharmacist_photo_url ? (
                      <div
                        className="w-28 h-36 rounded-2xl overflow-hidden border-2 shadow-sm bg-slate-50"
                        style={{ borderColor: theme.swatchPrimary }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={shop.pharmacist_photo_url}
                          alt={shop.pharmacist_name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-28 h-36 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 text-slate-400 flex flex-col items-center justify-center p-2 text-center">
                        <UserCheck className="w-9 h-9 mb-1.5 text-slate-400" />
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 leading-tight">
                          Passport Photo
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Structured Info Boxes */}
                  <div className="w-full flex-1 flex flex-col justify-between gap-2.5 text-sm">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        {t.pharmacistName}
                      </div>
                      <div className="font-extrabold text-slate-900 text-base leading-snug mt-0.5">
                        {shop.pharmacist_name}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        {t.qualification}
                      </div>
                      <div className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5">
                        {shop.pharmacist_qual}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        {t.uppcReg}
                      </div>
                      <div
                        className="font-mono font-bold text-xs sm:text-sm px-2 py-0.5 rounded-md border inline-block mt-1"
                        style={{
                          backgroundColor: theme.swatchBg,
                          color: theme.swatchPrimary,
                          borderColor: theme.swatchSecondary,
                        }}
                      >
                        {shop.uppc_reg_no}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Searchable Medicine Stock Directory */}
            <div
              ref={stockSectionRef}
              className={`border p-4 sm:p-6 scroll-mt-20 ${theme.card}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {t.stockDirTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHospital ? t.stockDirSubHospital : t.stockDirSubRetail}
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700 self-start">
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
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none bg-slate-50/40"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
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
                        onClick={() => {
                          setStatusFilter(val);
                          setCurrentPage(1);
                        }}
                        style={
                          active
                            ? {
                                backgroundColor: theme.swatchPrimary,
                                borderColor: theme.swatchPrimary,
                                color: "#ffffff",
                              }
                            : undefined
                        }
                        className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                          active
                            ? theme.activeFilter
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
                <div className="py-12 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  {initialMedicines.length === 0
                    ? lang === "hi"
                      ? "अभी कोई दवा सूचीबद्ध नहीं है।"
                      : "No medicines listed yet."
                    : t.noResults}
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-3 pr-3">{t.colBrand}</th>
                          {isHospital && (
                            <>
                              <th className="py-3 px-2">{t.colMfg}</th>
                              <th className="py-3 px-2">{t.colPtr}</th>
                              <th className="py-3 px-2">{t.colPtc}</th>
                            </>
                          )}
                          <th className="py-3 px-2">{t.colMrp}</th>
                          <th className="py-3 pl-2 text-right">{t.colStatus}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedMedicines.map((m) => (
                          <tr
                            key={m.id}
                            className="hover:bg-slate-50/80 transition"
                          >
                            <td className="py-3 pr-3">
                              <div className="font-bold text-slate-900 text-sm">
                                {m.brand}
                              </div>
                              <div className="text-xs text-slate-500">
                                {m.generic_salt}
                              </div>
                            </td>
                            {isHospital && (
                              <>
                                <td className="py-3 px-2 text-xs text-slate-700">
                                  {m.manufacturer}
                                </td>
                                <td className="py-3 px-2 text-xs font-semibold text-slate-700">
                                  ₹{Number(m.ptr).toFixed(2)}
                                </td>
                                <td className="py-3 px-2 text-xs font-bold text-emerald-800">
                                  ₹{Number(m.ptc).toFixed(2)}
                                </td>
                              </>
                            )}
                            <td className="py-3 px-2 text-xs font-semibold text-slate-700">
                              {Number(m.mrp) > 0
                                ? `₹${Number(m.mrp).toFixed(2)}`
                                : "—"}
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
                    {paginatedMedicines.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 text-sm leading-snug">
                              {m.brand}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {m.generic_salt}
                            </div>
                            {isHospital && m.manufacturer && m.manufacturer !== "-" && (
                              <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                                {m.manufacturer}
                              </div>
                            )}
                          </div>
                          <div className="shrink-0">
                            {renderStatusBadge(m.status)}
                          </div>
                        </div>
                        {(isHospital || Number(m.mrp) > 0) && (
                          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
                            {isHospital && (
                              <>
                                <span className="text-slate-600">
                                  <strong>PTR:</strong> ₹
                                  {Number(m.ptr).toFixed(2)}
                                </span>
                                <span className="font-semibold text-emerald-800">
                                  <strong>PTC:</strong> ₹
                                  {Number(m.ptc).toFixed(2)}
                                </span>
                              </>
                            )}
                            {Number(m.mrp) > 0 && (
                              <span className="text-slate-700">
                                <strong>MRP:</strong> ₹
                                {Number(m.mrp).toFixed(2)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Pagination Bar */}
                  <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span>
                        {lang === "hi"
                          ? `${startIdx + 1}–${endIdx} / कुल ${totalItems} दवाएं`
                          : `Showing ${startIdx + 1}–${endIdx} of ${totalItems}`}
                      </span>
                      <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                        <span>{lang === "hi" ? "प्रति पेज:" : "Per page:"}</span>
                        <span className="relative inline-flex items-center">
                          <select
                            value={pageSize}
                            onChange={(e) => {
                              setPageSize(Number(e.target.value));
                              setCurrentPage(1);
                            }}
                            aria-label="Medicines per page"
                            className="appearance-none bg-white border border-slate-300 rounded-lg pl-2.5 pr-7 py-1.5 text-xs font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                          >
                            {[10, 20, 30, 50, 100].map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2" />
                        </span>
                      </label>
                    </div>

                    {totalPages > 1 && (
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => goToPage(safePage - 1)}
                          disabled={safePage <= 1}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          {lang === "hi" ? "पिछला" : "Prev"}
                        </button>
                        {visiblePageNumbers.map((item, idx) =>
                          item === "ellipsis" ? (
                            <span
                              key={`e-${idx}`}
                              className="px-1.5 text-xs text-slate-400 select-none"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => goToPage(item)}
                              style={
                                item === safePage
                                  ? {
                                      backgroundColor: theme.swatchPrimary,
                                      borderColor: theme.swatchPrimary,
                                      color: "#ffffff",
                                    }
                                  : undefined
                              }
                              className={`min-w-[2rem] h-8 px-2 rounded-lg border text-xs font-bold transition ${
                                item === safePage
                                  ? "shadow-sm"
                                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              {item}
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          onClick={() => goToPage(safePage + 1)}
                          disabled={safePage >= totalPages}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                        >
                          {lang === "hi" ? "अगला" : "Next"}
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Dedicated Medical Store Footer (on EVERY customer pharmacy website) */}
      <footer
        className={`mt-auto ${theme.footer}`}
        style={{
          backgroundColor: theme.footerBgStyle,
          color: theme.footerTextStyle,
        }}
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-6 py-8 sm:py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-6 border-b border-white/15">
            {/* Store Identity */}
            <div>
              <h3 className="text-lg font-extrabold text-white leading-tight">
                {shop.name}
              </h3>
              <p className="text-xs opacity-90 mt-2 flex items-start gap-2 leading-relaxed">
                <MapPin
                  className={`w-4 h-4 shrink-0 mt-0.5 ${theme.footerAccent}`}
                  style={{ color: theme.footerAccentStyle }}
                />
                <span>{shop.address}</span>
              </p>
              <div className="mt-3 space-y-1.5 text-xs">
                <a
                  href={`tel:${shop.phone}`}
                  className="flex items-center gap-2 hover:underline opacity-95"
                >
                  <Phone
                    className={`w-3.5 h-3.5 ${theme.footerAccent}`}
                    style={{ color: theme.footerAccentStyle }}
                  />
                  {shop.phone}
                </a>
                <div className="flex items-center gap-2 opacity-90">
                  <Clock
                    className={`w-3.5 h-3.5 ${theme.footerAccent}`}
                    style={{ color: theme.footerAccentStyle }}
                  />
                  {shop.timings}
                </div>
              </div>
            </div>

            {/* Statutory Licensing */}
            <div>
              <div
                className={`text-[11px] font-bold uppercase tracking-wider mb-2.5 ${theme.footerAccent}`}
                style={{ color: theme.footerAccentStyle }}
              >
                Licence &amp; Compliance
              </div>
              <div className="space-y-1.5 text-xs opacity-95">
                <div>
                  <span className="opacity-75">{t.form20}:</span>{" "}
                  <strong className="font-mono text-white">{shop.form_20}</strong>
                </div>
                <div>
                  <span className="opacity-75">{t.form21}:</span>{" "}
                  <strong className="font-mono text-white">{shop.form_21}</strong>
                </div>
                <div>
                  <span className="opacity-75">{t.licenceHolder}:</span>{" "}
                  <strong className="text-white">{shop.owner_name}</strong>
                </div>
              </div>
            </div>

            {/* Pharmacist & QR */}
            <div>
              <div
                className={`text-[11px] font-bold uppercase tracking-wider mb-2.5 ${theme.footerAccent}`}
                style={{ color: theme.footerAccentStyle }}
              >
                Registered Pharmacist
              </div>
              <div className="space-y-1.5 text-xs opacity-95">
                <div className="font-bold text-white text-sm">
                  {shop.pharmacist_name}
                </div>
                <div>{shop.pharmacist_qual}</div>
                <div className="font-mono text-white">Reg. No: {shop.uppc_reg_no}</div>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                style={{
                  backgroundColor: "rgba(255,255,255,0.14)",
                  borderColor: "rgba(255,255,255,0.28)",
                  color: "#ffffff",
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-semibold border transition hover:opacity-90"
              >
                <QrCode className="w-3.5 h-3.5" />
                {t.counterQrBtn}
              </button>
            </div>
          </div>

          <div className="pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] opacity-80">
            <p>
              © {new Date().getFullYear()} {shop.name}. {t.footerNotice}
            </p>
            <p className="shrink-0">
              {t.stockUpdated}: {formatIndianDate(shop.stock_last_updated)}
            </p>
          </div>
        </div>
      </footer>

      <QrPosterModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shopName={shop.name}
        shopSlug={shop.slug}
        form20={shop.form_20}
        form21={shop.form_21}
        liveUrl={liveUrl}
        displayUrl={displayUrl}
        template={shop.template}
      />
    </div>
  );
}
