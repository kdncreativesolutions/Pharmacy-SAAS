"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Search,
} from "lucide-react";
import { formatIndianDate } from "@/lib/defaults";
import type { Medicine, MedicineStatus } from "@/lib/types";

interface PortalClientProps {
  slug: string;
  shopName: string;
  initialAuthenticated: boolean;
  initialLastUpdated: string;
  initialMedicines: Medicine[];
}

const NEXT_STATUS: Record<MedicineStatus, MedicineStatus> = {
  Available: "Low Stock",
  "Low Stock": "Out of Stock",
  "Out of Stock": "-",
  "-": "Available",
};

export function PortalClient({
  slug,
  shopName,
  initialAuthenticated,
  initialLastUpdated,
  initialMedicines,
}: PortalClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [lastUpdated, setLastUpdated] = useState(initialLastUpdated);
  const [medicines, setMedicines] = useState<Medicine[]>(initialMedicines);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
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

  async function handleCycleStatus(med: Medicine) {
    const next = NEXT_STATUS[med.status];
    const res = await fetch(`/api/shops/${slug}/medicines/${med.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      const data = await res.json();
      setMedicines((prev) =>
        prev.map((item) => (item.id === med.id ? data.medicine : item))
      );
      setLastUpdated(new Date().toISOString());
      showToast(`${med.brand} → ${next}`);
    }
  }

  const filtered = medicines.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.brand.toLowerCase().includes(q) ||
      m.generic_salt.toLowerCase().includes(q)
    );
  });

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
            {shopName} • Enter your 4-digit store PIN to update stock
            availability.
          </p>

          <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                4-Digit PIN
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter PIN (demo: 1234)"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>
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
              Unlock Weekly Stock Panel
            </button>
          </form>

          <Link
            href={`/${slug}`}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to public store page
          </Link>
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
          <Link
            href={`/${slug}`}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Live Page →
          </Link>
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

        {/* Toggle List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="relative mb-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine to toggle ON/OFF..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <p className="text-[11px] text-slate-500 mb-3">
            Tap any status badge to cycle: Available → Low Stock → Out of Stock.
          </p>

          <div className="divide-y divide-slate-100">
            {filtered.map((m) => {
              const cls =
                m.status === "Available"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : m.status === "Low Stock"
                    ? "bg-amber-100 text-amber-800 border-amber-200"
                    : m.status === "Out of Stock"
                      ? "bg-rose-100 text-rose-800 border-rose-200"
                      : "bg-slate-100 text-slate-600 border-slate-300";
              return (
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
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(m)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition hover:opacity-80 ${cls}`}
                  >
                    {m.status}
                  </button>
                </div>
              );
            })}
          </div>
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
