"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";
import {
  daysUntilRenewal,
  formatIndianDate,
  getShopDisplayStatus,
  getShopPublicUrl,
  getShopTypeBadge,
} from "@/lib/defaults";
import { getShopTheme } from "@/lib/themes";
import type { PublicShop, SubscriptionStatus } from "@/lib/types";
import { AdminShell } from "./AdminShell";

interface AdminShopsListClientProps {
  initialShops: PublicShop[];
  pendingLeadsCount: number;
  backend: "supabase" | "local";
}

function isShopPaused(s: PublicShop): boolean {
  return getShopDisplayStatus(s) === "paused";
}

function isShopPending(s: PublicShop): boolean {
  return getShopDisplayStatus(s) === "pending";
}

export function AdminShopsListClient({
  initialShops,
  pendingLeadsCount,
  backend,
}: AdminShopsListClientProps) {
  const router = useRouter();
  const [shops, setShops] = useState<PublicShop[]>(initialShops);

  useEffect(() => {
    setShops(initialShops);
  }, [initialShops]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "live" | "pending" | "renewal" | "paused"
  >("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  function showToast(msg: string, kind: "ok" | "err" = "ok") {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3200);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shops.filter((s) => {
      const paused = isShopPaused(s);
      const pending = isShopPending(s);
      const live = s.is_published && !paused;
      const days = daysUntilRenewal(s.renewal_date);

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "live" && live) ||
        (statusFilter === "pending" && pending) ||
        (statusFilter === "paused" && paused) ||
        (statusFilter === "renewal" && !pending && days <= 30);

      const matchFrom = !dateFrom || s.renewal_date >= dateFrom;
      const matchTo = !dateTo || s.renewal_date <= dateTo;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.owner_name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        getShopTypeBadge(s).label.toLowerCase().includes(q);

      return matchStatus && matchFrom && matchTo && matchQuery;
    });
  }, [shops, search, statusFilter, dateFrom, dateTo]);

  async function handleTogglePause(shop: PublicShop) {
    const status = getShopDisplayStatus(shop);
    const shouldGoLive = status !== "live";
    const nextPatch = shouldGoLive
      ? { is_published: true, subscription_status: "active" as SubscriptionStatus }
      : { is_published: false, subscription_status: "suspended" as SubscriptionStatus };

    const confirmMsg =
      status === "pending"
        ? `Approve & publish live website for "${shop.name}"?`
        : status === "paused"
          ? `Resume live website for "${shop.name}"?`
          : `Pause website for "${shop.name}"? Visitors will see the Renewal / Contact Support page.`;

    if (!window.confirm(confirmMsg)) {
      return;
    }

    // Optimistic update for instant feel
    const snapshot = shops;
    setShops((prev) =>
      prev.map((s) => (s.slug === shop.slug ? { ...s, ...nextPatch } : s))
    );

    const res = await adminFetch(`/api/shops/${shop.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextPatch),
    });
    if (res.status === 401) return;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setShops(snapshot);
      showToast(data.error || "Failed to update status.", "err");
      return;
    }
    setShops((prev) => prev.map((s) => (s.slug === shop.slug ? data.shop : s)));
    showToast(
      status === "pending"
        ? `${shop.name} approved & LIVE!`
        : shouldGoLive
          ? `${shop.name} resumed LIVE!`
          : `${shop.name} paused.`
    );
    router.refresh();
  }

  async function handleDelete(shop: PublicShop) {
    if (
      !window.confirm(
        `Permanently DELETE "${shop.name}" and all its medicines & logs?`
      )
    ) {
      return;
    }
    const snapshot = shops;
    setShops((prev) => prev.filter((s) => s.slug !== shop.slug));
    const res = await adminFetch(`/api/shops/${shop.slug}`, { method: "DELETE" });
    if (res.status === 401) return;
    if (!res.ok) {
      setShops(snapshot);
      const d = await res.json().catch(() => ({}));
      showToast(d.error || "Delete failed.", "err");
      return;
    }
    showToast(`Deleted "${shop.name}".`);
    router.refresh();
  }

  return (
    <AdminShell
      backend={backend}
      pendingLeadsCount={pendingLeadsCount}
      pageTitle="Manage Shops"
      pageSubtitle={`${filtered.length} of ${shops.length} pharmacies shown`}
      backHref="/admin"
      backLabel="Back"
      headerActions={
        <Link
          href="/admin/new"
          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add New Shop
        </Link>
      }
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Search & Status Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pharmacy name, owner, city or slug..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="inline-flex bg-slate-200/70 p-0.5 rounded-xl text-[11px] font-bold overflow-x-auto">
              {(
                [
                  ["all", "All"],
                  ["live", "Live"],
                  ["pending", "Pending"],
                  ["renewal", "Renewal"],
                  ["paused", "Paused"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStatusFilter(k)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                    statusFilter === k
                      ? "bg-white text-[#0A2240] shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Date-Wise Renewal Filter */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] pt-2 border-t border-slate-200/80">
            <span className="font-bold text-slate-600 uppercase tracking-wide">
              Renewal Date:
            </span>
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </label>
            <div className="flex items-center gap-1 ml-auto flex-wrap">
              {[
                ["Next 7d", 7],
                ["Next 30d", 30],
                ["Next 90d", 90],
              ].map(([lbl, d]) => (
                <button
                  key={String(lbl)}
                  type="button"
                  onClick={() => {
                    const t = new Date();
                    const end = new Date();
                    end.setDate(end.getDate() + Number(d));
                    setDateFrom(t.toISOString().slice(0, 10));
                    setDateTo(end.toISOString().slice(0, 10));
                  }}
                  className="px-2.5 py-1 rounded-md bg-white border border-slate-300 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 font-semibold"
                >
                  {lbl}
                </button>
              ))}
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                  }}
                  className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-600 font-bold hover:bg-rose-100"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase bg-slate-50/40">
                <th className="py-3 px-5">Pharmacy Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Color Theme</th>
                <th className="py-3 px-3">Renewal</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No pharmacies match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const th = getShopTheme(s.template);
                  const paused = isShopPaused(s);
                  const pending = isShopPending(s);
                  const days = daysUntilRenewal(s.renewal_date);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-5">
                        <Link
                          href={`/admin/shops/${s.slug}`}
                          className="font-bold text-slate-900 hover:text-emerald-700 text-sm block"
                        >
                          {s.name}
                        </Link>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {s.city} • {getShopPublicUrl(s.slug, s.custom_domain).replace(/^https?:\/\//, "")}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {(() => {
                          const badge = getShopTypeBadge(s);
                          return (
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] whitespace-nowrap ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          );
                        })()}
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
                        ) : pending ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                            <Clock className="w-3 h-3" />
                            PENDING
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            <CheckCircle2 className="w-3 h-3" />
                            LIVE
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          href={`/admin/shops/${s.slug}`}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center"
                        >
                          Manage
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleTogglePause(s)}
                          className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 ${
                            pending
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : paused
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-amber-100 hover:bg-amber-200 text-amber-900"
                          }`}
                        >
                          {pending ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Publish
                            </>
                          ) : paused ? (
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
                        <a
                          href={getShopPublicUrl(s.slug, s.custom_domain)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1.5 rounded-lg bg-[#0A2240] hover:bg-slate-800 text-white inline-flex items-center"
                          title={`Open ${getShopPublicUrl(s.slug, s.custom_domain)}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleDelete(s)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 font-bold inline-flex items-center gap-1"
                          title="Delete pharmacy without publishing"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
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

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold text-white ${
            toast.kind === "err" ? "bg-rose-700" : "bg-[#0A2240]"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </AdminShell>
  );
}
