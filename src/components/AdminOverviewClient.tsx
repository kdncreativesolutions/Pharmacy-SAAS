"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  Store,
  Users,
} from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";
import {
  daysUntilRenewal,
  formatIndianDate,
  getShopDisplayStatus,
  getShopTypeBadge,
} from "@/lib/defaults";
import { getShopTheme } from "@/lib/themes";
import type { PublicShop, SubscriptionStatus } from "@/lib/types";
import { AdminShell } from "./AdminShell";

interface AdminOverviewClientProps {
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

export function AdminOverviewClient({
  initialShops,
  pendingLeadsCount,
  backend,
}: AdminOverviewClientProps) {
  const router = useRouter();
  const [shops, setShops] = useState<PublicShop[]>(initialShops);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  useEffect(() => {
    setShops(initialShops);
  }, [initialShops]);

  function showToast(msg: string, kind: "ok" | "err" = "ok") {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3200);
  }

  const stats = useMemo(() => {
    const total = shops.length;
    const retail = shops.filter((s) => s.shop_type === "retail").length;
    const hospital = shops.filter((s) => s.shop_type === "hospital").length;
    const paused = shops.filter((s) => isShopPaused(s)).length;
    const pendingApproval = shops.filter((s) => isShopPending(s)).length;
    const live = shops.filter((s) => s.is_published && !isShopPaused(s)).length;
    const expired = shops.filter(
      (s) => !isShopPaused(s) && !isShopPending(s) && daysUntilRenewal(s.renewal_date) < 0
    ).length;
    const dueSoon = shops.filter((s) => {
      const d = daysUntilRenewal(s.renewal_date);
      return !isShopPaused(s) && !isShopPending(s) && d >= 0 && d <= 30;
    }).length;
    const healthyLive = Math.max(0, live - expired - dueSoon);
    const pendingLeads = pendingLeadsCount;

    const renewalAlerts = shops
      .map((s) => ({ shop: s, days: daysUntilRenewal(s.renewal_date) }))
      .filter((x) => x.days <= 30 && !isShopPending(x.shop))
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
      pendingApproval,
      live,
      expired,
      dueSoon,
      healthyLive,
      pendingLeads,
      renewalAlerts,
      byPlan,
    };
  }, [shops, pendingLeadsCount]);

  async function handleTogglePause(shop: PublicShop) {
    const pausedNow = isShopPaused(shop);
    const nextPatch = pausedNow
      ? { is_published: true, subscription_status: "active" as SubscriptionStatus }
      : { is_published: false, subscription_status: "suspended" as SubscriptionStatus };

    if (
      !window.confirm(
        pausedNow
          ? `Resume live website for "${shop.name}"?`
          : `Pause website for "${shop.name}"?`
      )
    ) {
      return;
    }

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
      showToast(data.error || "Failed to update shop status.", "err");
      return;
    }
    setShops((prev) =>
      prev.map((s) => (s.slug === shop.slug ? data.shop : s))
    );
    showToast(pausedNow ? `${shop.name} is now LIVE!` : `${shop.name} paused.`);
    router.refresh();
  }

  const retailPct = stats.total > 0 ? Math.round((stats.retail / stats.total) * 100) : 0;
  const hospitalPct = stats.total > 0 ? 100 - retailPct : 0;
  const circumference = 2 * Math.PI * 36;
  const retailDash = (retailPct / 100) * circumference;

  return (
    <AdminShell
      backend={backend}
      pendingLeadsCount={stats.pendingLeads}
      pageTitle="Executive Dashboard"
      pageSubtitle="Live overview of all pharmacies, renewals & approvals"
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
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div
          className="rounded-3xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4"
          style={{
            background: "linear-gradient(135deg, #061529 0%, #0A2240 55%, #065f46 100%)",
          }}
        >
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
              MedVerify UP SaaS
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              {stats.total} Pharmacies Managed • {stats.live} Live Online
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1">
              {stats.pendingLeads > 0
                ? `${stats.pendingLeads} new onboarding lead(s) waiting for your approval.`
                : "All onboarding leads are reviewed and up to date."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/admin/shops"
              className="px-4 py-2.5 rounded-xl bg-white text-[#0A2240] hover:bg-slate-100 text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
            >
              Manage Shops
              <ArrowRight className="w-4 h-4" />
            </Link>
            {stats.pendingLeads > 0 && (
              <Link
                href="/admin/leads"
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0A2240] text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
              >
                Review Leads ({stats.pendingLeads})
              </Link>
            )}
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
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

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0A2240] leading-none">
                {stats.live}
                <span className="text-xs font-semibold text-slate-400 ml-1">
                  {stats.pendingApproval > 0 && stats.paused > 0
                    ? `/ ${stats.paused} paused • ${stats.pendingApproval} pending`
                    : stats.pendingApproval > 0
                      ? `/ ${stats.pendingApproval} pending`
                      : `/ ${stats.paused} paused`}
                </span>
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">
                Live Websites
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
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

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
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

        {/* Renewal Alerts */}
        {stats.renewalAlerts.length > 0 && (
          <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
                <BellRing className="w-4 h-4 text-amber-600" />
                Subscription Renewal Reminders ({stats.renewalAlerts.length})
              </div>
              <span className="text-xs font-semibold text-amber-800">
                Notify owners on WhatsApp or pause expired sites
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.renewalAlerts.map(({ shop, days }) => {
                const paused = isShopPaused(shop);
                return (
                  <div
                    key={shop.id}
                    className="bg-white rounded-xl border border-amber-200 p-3.5 flex items-center justify-between gap-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/shops/${shop.slug}`}
                        className="font-bold text-xs text-slate-900 hover:text-emerald-700 truncate block"
                      >
                        {shop.name}
                      </Link>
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
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={buildOwnerRenewalWhatsApp(shop, days)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Send WhatsApp Reminder"
                        className="p-1.5 rounded-lg bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366]/25"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleTogglePause(shop)}
                        title={paused ? "Resume website" : "Pause website"}
                        className={`p-1.5 rounded-lg ${
                          paused
                            ? "bg-blue-600 text-white hover:bg-blue-700"
                            : "bg-amber-100 text-amber-800 hover:bg-amber-200"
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

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Donut Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0A2240] mb-5">
              Retail vs Hospital Pharmacies
            </h3>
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
              <div className="space-y-3 text-xs">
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

          {/* Subscription Status Bars */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0A2240] mb-4">
              Subscription Health
            </h3>
            <div className="space-y-3 text-xs">
              {[
                ["Healthy Live", stats.healthyLive, "#047857"],
                ["Renewal Due (≤30d)", stats.dueSoon, "#d97706"],
                ["Pending Approval", stats.pendingApproval, "#6366f1"],
                ["Expired", stats.expired, "#e11d48"],
                ["Paused", stats.paused, "#475569"],
              ].map(([label, val, color]) => {
                const count = Number(val);
                const pct =
                  stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={String(label)}>
                    <div className="flex justify-between font-semibold text-slate-700 mb-1">
                      <span>{label}</span>
                      <span>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: String(color),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plan Tiers Bars */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0A2240] mb-4">
              Plan Tiers Breakdown
            </h3>
            <div className="space-y-4 text-xs">
              {[
                ["Retail Starter (₹2,999)", stats.byPlan.starter, "#10b981"],
                ["Retail Auto-Sync (₹5,999)", stats.byPlan.autosync, "#0f766e"],
                ["Hospital Enterprise (₹14,999)", stats.byPlan.enterprise, "#0A2240"],
              ].map(([label, val, color]) => {
                const count = Number(val);
                const pct =
                  stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={String(label)}>
                    <div className="flex justify-between font-semibold text-slate-700 mb-1">
                      <span>{label}</span>
                      <span>{count}</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: String(color),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Pharmacies Snapshot */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0A2240]">
              Recent Pharmacies
            </h3>
            <Link
              href="/admin/shops"
              className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              View All Shops
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {shops.slice(0, 5).map((s) => {
              const th = getShopTheme(s.template);
              const paused = isShopPaused(s);
              const pending = isShopPending(s);
              return (
                <div
                  key={s.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: th.swatchPrimary }}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {s.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {s.city} • {getShopTypeBadge(s).label} • Valid till{" "}
                        {formatIndianDate(s.renewal_date)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        paused
                          ? "bg-rose-100 text-rose-800"
                          : pending
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {paused ? "PAUSED" : pending ? "PENDING" : "LIVE"}
                    </span>
                    <Link
                      href={`/admin/shops/${s.slug}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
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
