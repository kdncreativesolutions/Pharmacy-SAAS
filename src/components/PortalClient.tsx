"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Search,
  Upload,
} from "lucide-react";
import {
  buildAgencyWhatsAppUrl,
  formatIndianDate,
  getPlanFeatures,
  getShopPublicUrl,
} from "@/lib/defaults";
import type { Medicine, MedicineStatus, PlanTier } from "@/lib/types";
import { TablePagination } from "./TablePagination";

interface PortalClientProps {
  slug: string;
  shopName: string;
  planTier: PlanTier;
  initialAuthenticated: boolean;
  initialLastUpdated: string;
  initialMedicines: Medicine[];
}

function statusSelectClass(status: MedicineStatus): string {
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

export function PortalClient({
  slug,
  shopName,
  planTier,
  initialAuthenticated,
  initialLastUpdated,
  initialMedicines,
}: PortalClientProps) {
  const features = getPlanFeatures(planTier);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [lastUpdated, setLastUpdated] = useState(initialLastUpdated);
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const listTopRef = useRef<HTMLDivElement | null>(null);
  const [stockFile, setStockFile] = useState<File | null>(null);
  const [uploadMode, setUploadMode] = useState<"merge" | "append" | "replace">("merge");
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(pin.trim())) {
      setError("Please enter a valid 6-digit numeric PIN.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/portal/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid PIN");
        return;
      }
      setAuthenticated(true);
      const medRes = await fetch(`/api/shops/${slug}/medicines`);
      if (medRes.ok) {
        const medData = await medRes.json();
        setMedicines(medData.medicines || []);
      }
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmToday() {
    setLoading(true);
    try {
      const res = await fetch(`/api/shops/${slug}/confirm`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setLastUpdated(data.stock_last_updated);
        showToast("Stock confirmed for this week! Live date updated.");
      } else {
        showToast(data.error || "Failed to confirm.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleChangeStatus(med: Medicine, next: MedicineStatus) {
    const prevList = medicines;
    setMedicines((prev) =>
      prev.map((item) => (item.id === med.id ? { ...item, status: next } : item))
    );
    const res = await fetch(`/api/shops/${slug}/medicines/${med.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) {
      setMedicines(prevList);
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Failed to update status.");
      return;
    }
    const data = await res.json();
    setMedicines((prev) =>
      prev.map((item) => (item.id === med.id ? data.medicine : item))
    );
    setLastUpdated(new Date().toISOString());
    showToast(`${med.brand} → ${next}`);
  }

  async function handleOwnerExcelUpload() {
    if (!stockFile) {
      showToast("Please select an Excel (.xlsx/.xls) or CSV file first.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", stockFile);
      fd.append("mode", uploadMode);
      const res = await fetch(`/api/shops/${slug}/import-csv`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed. Please check the file.");
        return;
      }
      setStockFile(null);
      setLastUpdated(data.stock_last_updated);
      const medRes = await fetch(`/api/shops/${slug}/medicines`);
      if (medRes.ok) {
        const medData = await medRes.json();
        setMedicines(medData.medicines || []);
      }
      if (data.mode === "merge") {
        showToast(
          `Updated ${data.updated ?? 0} existing • Added ${data.added ?? 0} new medicines!`
        );
      } else {
        showToast(`Uploaded ${data.imported} medicines successfully!`);
      }
    } catch {
      showToast("Network error during upload.");
    } finally {
      setUploading(false);
    }
  }

  async function handlePortalLogout() {
    await fetch("/api/portal/logout", { method: "POST" }).catch(() => {});
    setAuthenticated(false);
    setPin("");
    setMedicines([]);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter(
      (m) =>
        m.brand.toLowerCase().includes(q) ||
        m.generic_salt.toLowerCase().includes(q)
    );
  }, [medicines, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMedicines = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  // Always point "View Live Page" / "Back to store" to the subdomain URL (e.g. https://neerpharma.dawaup.in)
  // in production, while keeping localhost / preview paths working during dev.
  const [liveStoreHref, setLiveStoreHref] = useState<string>(() =>
    getShopPublicUrl(slug)
  );
  useEffect(() => {
    setLiveStoreHref(getShopPublicUrl(slug, null, window.location.origin));
  }, [slug]);

  function handlePortalPageChange(page: number) {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Store Owner Weekly Update
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {shopName} • Enter your 6-digit store PIN to manage stock
            availability.
          </p>

          <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                6-Digit PIN (Numbers Only)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={pin}
                  onKeyDown={(e) => {
                    const allowed = [
                      "Backspace",
                      "Delete",
                      "Tab",
                      "ArrowLeft",
                      "ArrowRight",
                      "Home",
                      "End",
                      "Enter",
                    ];
                    if (
                      allowed.includes(e.key) ||
                      e.ctrlKey ||
                      e.metaKey
                    ) {
                      return;
                    }
                    if (!/^[0-9]$/.test(e.key)) {
                      e.preventDefault();
                      setError("Only digits (0–9) are allowed. No letters or symbols.");
                    }
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData("text");
                    if (/[^0-9]/.test(pasted)) {
                      e.preventDefault();
                      const cleaned = pasted.replace(/[^0-9]/g, "").slice(0, 6);
                      setPin(cleaned);
                      setError("Only digits (0–9) are allowed.");
                    }
                  }}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/[^0-9]/g, "").slice(0, 6);
                    setPin(digitsOnly);
                    if (error) setError("");
                  }}
                  placeholder="000000"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.25em] font-mono focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Only a 6-digit numeric PIN is accepted.
              </p>
            </div>
            {error && (
              <div className="text-xs font-semibold text-rose-600">{error}</div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm shadow transition flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Unlock Pharmacy Portal
            </button>

            <div className="text-center pt-1">
              <a
                href={buildAgencyWhatsAppUrl(
                  `Namaste! I forgot the 6-digit Owner Portal PIN for *${shopName}* (/${slug}). Please reset my PIN.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Forgot PIN? Contact Admin
              </a>
            </div>
          </form>

          <a
            href={liveStoreHref}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to public store page
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-slate-900">{shopName}</div>
            <div className="text-[11px] text-slate-500">
              Owner Weekly Stock Portal
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={liveStoreHref}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Live Page →
            </a>
            <button
              type="button"
              onClick={() => void handlePortalLogout()}
              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-6 space-y-5">
        {/* 1-Click Confirm */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              No Stock Change This Week?
            </div>
            <div className="text-sm text-emerald-900 mt-0.5">
              Last Updated: <strong>{formatIndianDate(lastUpdated)}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={handleConfirmToday}
            disabled={loading}
            className="shrink-0 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow transition inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            Confirm Stock (Today)
          </button>
        </div>

        {/* Self-Service Excel / CSV Stock Upload (Tier 2 Auto-Sync & Tier 3 Hospital Enterprise) */}
        {features.excelUpload ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                Upload Daily / Weekly Excel Stock
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Update your medicines directly without calling admin support.
              </p>
            </div>
            <div className="flex gap-1.5">
              <a
                href="/api/template?format=xlsx"
                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Blank Excel
              </a>
              <a
                href="/api/template?format=csv"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Blank CSV
              </a>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700 truncate">
              {stockFile
                ? `Selected: ${stockFile.name}`
                : "Select Excel (.xlsx / .xls) or CSV file"}
            </span>
            <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setStockFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ["merge", "Keep Old + Update Name", "Best for daily stock changes"],
                ["append", "Keep Old + Add New", "Adds rows without replacing"],
                ["replace", "Replace Entire List", "Clears old & uploads fresh"],
              ] as const
            ).map(([val, title, sub]) => (
              <button
                key={val}
                type="button"
                onClick={() => setUploadMode(val)}
                className={`text-left p-2.5 rounded-xl border-2 transition ${
                  uploadMode === val
                    ? val === "replace"
                      ? "border-rose-500 bg-rose-50"
                      : "border-emerald-600 bg-emerald-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="text-[11px] font-extrabold text-slate-900">
                  {title}
                </div>
                <div className="text-[10px] text-slate-500">{sub}</div>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={uploading || !stockFile}
            onClick={() => void handleOwnerExcelUpload()}
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold shadow inline-flex items-center justify-center gap-2"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {uploading ? "Uploading..." : "Upload & Update Live Website"}
          </button>
        </div>
        ) : (
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-amber-900 uppercase tracking-wide">
                Retail Starter Plan • Manual Weekly Update
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                Excel / CSV upload (Marg, Vyapar, Tally) + Hindi toggle + own .in domain are available in{" "}
                <strong>Retail Auto-Sync (₹5,999/yr)</strong>.
              </p>
            </div>
            <a
              href={buildAgencyWhatsAppUrl(
                `Namaste! I want to upgrade *${shopName}* from Retail Starter to Retail Auto-Sync (₹5,999/yr) for Excel upload & Hindi toggle.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold text-center"
            >
              Upgrade Plan →
            </a>
          </div>
        )}

        {/* Toggle List */}
        <div
          ref={listTopRef}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 scroll-mt-20"
        >
          <div className="relative mb-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search medicine to toggle ON/OFF..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <p className="text-[11px] text-slate-500 mb-3">
            Use the status dropdown on any medicine to update availability instantly.
          </p>

          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              No medicines match your search.
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {paginatedMedicines.map((m) => (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {m.brand}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {m.generic_salt}
                      </div>
                    </div>
                    <select
                      value={m.status}
                      onChange={(e) =>
                        void handleChangeStatus(m, e.target.value as MedicineStatus)
                      }
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border outline-none cursor-pointer ${statusSelectClass(m.status)}`}
                    >
                      <option value="Available">Available</option>
                      <option value="Low Stock">Low Stock</option>
                      <option value="Out of Stock">Out of Stock</option>
                      <option value="-">-</option>
                    </select>
                  </div>
                ))}
              </div>
              <TablePagination
                totalItems={filtered.length}
                currentPage={safePage}
                pageSize={pageSize}
                onPageChange={handlePortalPageChange}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                accentColor="#047857"
              />
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium">
          {toast}
        </div>
      )}
    </div>
  );
}
