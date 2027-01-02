"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Store,
  Users,
  X,
} from "lucide-react";

interface AdminShellProps {
  children: React.ReactNode;
  backend: "supabase" | "local";
  pendingLeadsCount?: number;
  pageTitle: string;
  pageSubtitle?: string;
  backHref?: string;
  backLabel?: string;
  headerActions?: React.ReactNode;
}

export function AdminShell({
  children,
  backend,
  pendingLeadsCount = 0,
  pageTitle,
  pageSubtitle,
  backHref,
  backLabel = "Back",
  headerActions,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const IDLE_LIMIT_SECONDS = 20 * 60;
  const EXP_STORAGE_KEY = "dawaup_admin_exp";
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  // Automatic 20-minute session & idle countdown synced strictly with server cookie expiry
  useEffect(() => {
    let active = true;
    let loggedOut = false;
    let idleDeadline = Date.now() + IDLE_LIMIT_SECONDS * 1000;
    let serverDeadline: number | null = null;

    // Seed from sessionStorage for zero-flash continuity across refreshes/navigations
    try {
      const cached = Number(window.sessionStorage.getItem(EXP_STORAGE_KEY));
      if (Number.isFinite(cached) && cached > Date.now()) {
        serverDeadline = cached;
      }
    } catch {
      // Ignore storage access errors
    }

    const logout = async () => {
      if (loggedOut) return;
      loggedOut = true;
      try {
        window.sessionStorage.removeItem(EXP_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      router.push("/admin/login?reason=timeout");
      router.refresh();
    };

    const updateRemaining = () => {
      if (!active || loggedOut || serverDeadline === null) return;
      const effectiveDeadline = Math.min(idleDeadline, serverDeadline);
      const secs = Math.max(0, Math.ceil((effectiveDeadline - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0) {
        void logout();
      }
    };

    const resetIdle = () => {
      idleDeadline = Date.now() + IDLE_LIMIT_SECONDS * 1000;
    };

    // Always sync authoritative server cookie expiration (never resets to 20:00 on refresh)
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (!data.authenticated || typeof data.remainingSeconds !== "number") {
          void logout();
          return;
        }
        serverDeadline = Date.now() + data.remainingSeconds * 1000;
        try {
          window.sessionStorage.setItem(EXP_STORAGE_KEY, String(serverDeadline));
        } catch {
          // Ignore storage errors
        }
        updateRemaining();
      })
      .catch(() => {});

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((evt) => window.addEventListener(evt, resetIdle, { passive: true }));
    const interval = setInterval(updateRemaining, 1000);
    updateRemaining();

    return () => {
      active = false;
      clearInterval(interval);
      events.forEach((evt) => window.removeEventListener(evt, resetIdle));
    };
  }, [IDLE_LIMIT_SECONDS, router]);

  const formattedCountdown =
    remainingSeconds === null
      ? "--:--"
      : `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(
          remainingSeconds % 60
        ).padStart(2, "0")}`;
  const isCritical = remainingSeconds !== null && remainingSeconds <= 120;
  const isWarning =
    remainingSeconds !== null && !isCritical && remainingSeconds <= 300;

  async function handleLogout() {
    try {
      window.sessionStorage.removeItem(EXP_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const navItems = [
    {
      href: "/admin",
      label: "Dashboard",
      icon: LayoutDashboard,
      active: pathname === "/admin",
    },
    {
      href: "/admin/shops",
      label: "Manage Shops",
      icon: Store,
      active: pathname.startsWith("/admin/shops"),
    },
    {
      href: "/admin/new",
      label: "Add New Shop",
      icon: PlusCircle,
      active: pathname === "/admin/new",
    },
    {
      href: "/admin/leads",
      label: "Onboarding Leads",
      icon: Users,
      active: pathname === "/admin/leads",
      badge: pendingLeadsCount,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0A2240] text-white">
      {/* Brand */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="bg-white rounded-lg px-2 py-1 shadow-sm shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/dawaup-logo-white.png"
              alt="DawaUP"
              className="h-6 w-auto object-contain"
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 leading-tight">
            Admin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Main Menu
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                item.active
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.badge && item.badge > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0A2240] text-[10px] font-extrabold">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Status + Sign Out */}
      <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
        <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-[11px]">
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
            {backend === "supabase" ? (
              <span className="text-emerald-300 font-semibold">
                Supabase Connected
              </span>
            ) : (
              <span className="text-amber-300 font-semibold">
                Local Demo Mode
              </span>
            )}
          </div>
          <div
            className={`flex items-center justify-between gap-2 ${
              isCritical
                ? "text-rose-300 font-bold"
                : isWarning
                  ? "text-amber-300 font-semibold"
                  : "text-slate-300"
            }`}
          >
            <span className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Session timeout</span>
            </span>
            <span className="font-mono tabular-nums font-bold">
              {formattedCountdown}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-bold transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30 shadow-xl">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Page Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              {backHref && (
                <Link
                  href={backHref}
                  prefetch={false}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{backLabel}</span>
                </Link>
              )}
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-[#0A2240] truncate leading-tight">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                    {pageSubtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                title="Admin session timeout (20 min)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold font-mono tabular-nums transition ${
                  isCritical
                    ? "bg-rose-50 border-rose-300 text-rose-700 animate-pulse"
                    : isWarning
                      ? "bg-amber-50 border-amber-300 text-amber-800"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formattedCountdown}</span>
              </div>
              {headerActions}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
