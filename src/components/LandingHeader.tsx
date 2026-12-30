import Link from "next/link";
import { Building2, Eye, Home, ShieldCheck } from "lucide-react";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-3">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-sm group-hover:bg-emerald-800 transition">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 leading-tight text-base tracking-tight">
                  MedVerify <span className="text-emerald-700">UP</span>
                </div>
                <div className="text-[11px] font-medium text-slate-500">
                  Dynamic FSDA Pharmacy SaaS
                </div>
              </div>
            </Link>
            <span className="sm:hidden inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              UP FSDA 2026
            </span>
          </div>

          <nav
            className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto"
            aria-label="Main Navigation"
          >
            <Link
              href="/"
              className="flex-1 sm:flex-none whitespace-nowrap px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white text-emerald-800 shadow-sm flex items-center justify-center gap-1.5"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Sales Landing</span>
            </Link>
            <Link
              href="/shree-ganesh-medical"
              className="flex-1 sm:flex-none whitespace-nowrap px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>Retail Demo</span>
            </Link>
            <Link
              href="/arogya-hospital-pharmacy"
              className="flex-1 sm:flex-none whitespace-nowrap px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5"
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <span>Hospital Demo</span>
            </Link>
            <Link
              href="/admin"
              className="flex-1 sm:flex-none whitespace-nowrap px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5"
            >
              <span>Master Admin</span>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
