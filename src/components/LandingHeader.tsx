"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, MessageCircle, ShieldCheck, X } from "lucide-react";
import { buildAgencyWhatsAppUrl } from "@/lib/defaults";
import type { Lang } from "@/lib/types";

interface LandingHeaderProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function LandingHeader({ lang, onChangeLang }: LandingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isHi = lang === "hi";
  const navLinks = [
    { href: "#fsda-order", label: isHi ? "FSDA आदेश" : "FSDA Order" },
    { href: "#features", label: isHi ? "विशेषताएँ" : "Features" },
    { href: "#how-it-works", label: isHi ? "कैसे काम करता है" : "How it works" },
    { href: "#pricing", label: isHi ? "कीमत" : "Pricing" },
    { href: "#faqs", label: isHi ? "सवाल-जवाब" : "FAQs" },
    { href: "#contact", label: isHi ? "संपर्क" : "Contact" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-sm group-hover:bg-emerald-800 transition">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-[#0A2240] leading-tight text-base tracking-tight">
                MedVerify <span className="text-emerald-700">UP</span>
              </div>
              <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                {isHi ? "FSDA फार्मेसी वेबसाइट" : "FSDA Compliance Websites"}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-emerald-700 transition"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Actions (NO Admin Login button on public homepage — use /admin directly!) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Hindi / English Toggle */}
            <div className="inline-flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => onChangeLang("en")}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition ${
                  lang === "en"
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang("hi")}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition ${
                  lang === "hi"
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                हिन्दी
              </button>
            </div>

            <Link
              href="/shree-ganesh-medical"
              className="hidden md:inline-flex px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              {isHi ? "लाइव डेमो" : "Live Demo"}
            </Link>
            <a
              href="#register"
              className="hidden sm:inline-flex px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition"
            >
              {isHi ? "पंजीकरण करें →" : "Register Pharmacy →"}
            </a>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="lg:hidden pb-4 pt-2 border-t border-slate-100 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/shree-ganesh-medical"
                onClick={() => setMenuOpen(false)}
                className="text-center px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                {isHi ? "लाइव डेमो देखें" : "View Live Demo"}
              </Link>
              <a
                href="#register"
                onClick={() => setMenuOpen(false)}
                className="text-center px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold"
              >
                {isHi ? "पंजीकरण करें →" : "Register Pharmacy →"}
              </a>
              <a
                href={buildAgencyWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-center px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                {isHi ? "व्हाट्सएप पर चैट करें" : "Chat on WhatsApp"}
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
