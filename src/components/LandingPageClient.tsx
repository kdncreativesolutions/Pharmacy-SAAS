"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from "lucide-react";
import { AGENCY_WHATSAPP_DISPLAY, buildAgencyWhatsAppUrl } from "@/lib/defaults";
import type { Lang } from "@/lib/types";
import { FaqAccordion } from "./FaqAccordion";
import { LandingHeader } from "./LandingHeader";
import { OnboardingForm } from "./OnboardingForm";
import { WhatsAppFloat } from "./WhatsAppFloat";

export function LandingPageClient() {
  const [lang, setLang] = useState<Lang>("en");
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "autosync" | "enterprise">("starter");
  const [planTrigger, setPlanTrigger] = useState(0);
  const isHi = lang === "hi";

  function handleSelectPlan(plan: "starter" | "autosync" | "enterprise") {
    setSelectedPlan(plan);
    setPlanTrigger((n) => n + 1);
    const el = document.getElementById("register");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <LandingHeader lang={lang} onChangeLang={setLang} />

      <main className="flex-1">
        {/* HERO */}
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold border border-emerald-200 mb-5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  {isHi
                    ? "उत्तर प्रदेश के रिटेल और अस्पताल मेडिकल स्टोर्स के लिए"
                    : "For retail & hospital pharmacies in Uttar Pradesh"}
                </div>
                <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0A2240] tracking-tight leading-[1.15]">
                  {isHi ? (
                    <>
                      नए <span className="text-emerald-700">FSDA नियम</span> के
                      लिए आपके मेडिकल स्टोर की वेबसाइट
                    </>
                  ) : (
                    <>
                      Your medical store website for the{" "}
                      <span className="text-emerald-700">new FSDA</span>{" "}
                      requirement
                    </>
                  )}
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                  {isHi
                    ? "अपने मेडिकल स्टोर के लिए ड्रग लाइसेंस, पंजीकृत फार्मासिस्ट विवरण, दवा स्टॉक और काउंटर QR कोड के साथ आसान और प्रोफेशनल वेबसाइट बनाएं — Marg ERP, Excel या CSV से तुरंत अपलोड के साथ।"
                    : "Create a simple, professional, mobile-friendly website for your pharmacy with Drug Licence details, registered pharmacist info, searchable medicine stock, and a scannable Counter QR code — with 1-click import from Marg ERP, Excel, or CSV."}
                </p>

                <div className="mt-7 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                  <a
                    href="#register"
                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-base shadow-md hover:shadow-lg transition inline-flex items-center justify-center gap-2"
                  >
                    {isHi ? "अपना मेडिकल स्टोर रजिस्टर करें" : "Register Your Pharmacy"}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href={buildAgencyWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm sm:text-base shadow-sm transition inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-5 h-5 fill-current" />
                    {isHi ? "व्हाट्सएप पर चैट करें" : "Chat on WhatsApp"}
                  </a>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-slate-700">
                  {(isHi
                    ? [
                        "Marg / Excel स्टॉक अपलोड",
                        "FSDA अनिवार्य विवरण",
                        "असली स्कैन होने वाला QR कोड",
                      ]
                    : [
                        "Marg / Excel Stock Import",
                        "FSDA-Required Details",
                        "Real Scannable Counter QR",
                      ]
                  ).map((item) => (
                    <span key={item} className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Preview Mockup */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-w-md mx-auto">
                  <div className="bg-slate-100 px-4 py-2.5 flex items-center gap-2 border-b border-slate-200">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-[11px] font-mono text-slate-500 truncate">
                      dawaup.in/shree-ganesh-medical
                    </span>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-900 to-emerald-700 p-5 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-semibold">
                        <ShieldCheck className="w-3 h-3" />
                        {isHi ? "UP FSDA जन सूचना पोर्टल" : "UP FSDA Disclosure Portal"}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-950 text-[10px] font-bold">
                        EN | हिन्दी
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-extrabold leading-tight">
                      Shree Ganesh Medical Store
                    </h3>
                    <p className="text-xs text-emerald-100 mt-1">
                      {isHi
                        ? "अलीगंज, लखनऊ, उत्तर प्रदेश • साप्ताहिक स्टॉक अपडेट"
                        : "Aliganj, Lucknow, Uttar Pradesh • Stock Updated Weekly"}
                    </p>
                  </div>

                  <div className="p-4 space-y-3 bg-slate-50 border-t border-slate-200">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="min-w-0 p-3 rounded-xl bg-white border border-slate-300 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          {isHi ? "ड्रग लाइसेंस" : "Drug Licence"}
                        </div>
                        <div className="text-[11px] sm:text-xs font-mono font-bold text-[#0A2240] mt-0.5 break-all leading-snug">
                          UP32/20/2024/019482
                        </div>
                      </div>
                      <div className="min-w-0 p-3 rounded-xl bg-white border border-slate-300 shadow-sm">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          {isHi ? "फार्मासिस्ट" : "Pharmacist"}
                        </div>
                        <div className="text-[11px] sm:text-xs font-bold text-[#0A2240] mt-0.5 break-words leading-snug">
                          Anurag Mishra
                        </div>
                        <div className="text-[10px] font-mono font-semibold text-emerald-700">
                          UPPC-74821
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-300 shadow-sm space-y-2">
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-[11px] text-slate-500">
                        <Search className="w-3.5 h-3.5" />
                        {isHi
                          ? "दवा का नाम या जेनेरिक सॉल्ट खोजें..."
                          : "Search medicine or generic salt..."}
                      </div>
                      <div className="flex items-center justify-between text-xs pt-0.5">
                        <span className="font-semibold text-slate-800">
                          Dolo 650 Tablet
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {isHi ? "उपलब्ध" : "Available"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          Pan-D Capsule
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {isHi ? "उपलब्ध" : "Available"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        href="/shree-ganesh-medical"
                        className="flex-1 text-center py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition"
                      >
                        {isHi ? "रिटेल डेमो →" : "Open Retail Demo →"}
                      </Link>
                      <Link
                        href="/arogya-hospital-pharmacy"
                        className="flex-1 text-center py-2.5 rounded-xl bg-[#0A2240] hover:bg-slate-800 text-white text-xs font-bold transition"
                      >
                        {isHi ? "अस्पताल PTR/PTC →" : "Hospital PTR/PTC →"}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FSDA ORDER */}
        <section id="fsda-order" className="bg-slate-50 border-b border-slate-200 py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240]">
              {isHi ? "यूपी FSDA वेबसाइट नियम" : "UP FSDA Website Requirement"}
            </h2>
            <div className="w-16 h-1 bg-emerald-600 rounded-full mx-auto mt-3 mb-5" />
            <p className="text-sm sm:text-base text-slate-600 max-w-3xl mx-auto leading-relaxed">
              {isHi
                ? "01 अक्टूबर 2026 के यूपी FSDA आदेश (परिपत्र FSDA/OC/2026-27/3208 एवं 24 नवम्बर 2026 की प्रेस विज्ञप्ति) के अनुसार, उत्तर प्रदेश के सभी 75 जिलों के रिटेल और अस्पताल मेडिकल स्टोर्स को लाइसेंस विवरण, पंजीकृत फार्मासिस्ट जानकारी, साप्ताहिक दवा स्टॉक और काउंटर QR कोड वाली पब्लिक वेबसाइट रखनी अनिवार्य है।"
                : "As per the UP FSDA order dated 01 October 2026 (Circular FSDA/OC/2026-27/3208 & UP Government press release dated 24 November 2026), retail medical stores and hospital pharmacies across all 75 districts of Uttar Pradesh must maintain a public website displaying licence details, appointed pharmacist information, weekly medicine stock, and a counter QR code."}
            </p>
            <p className="text-xs text-slate-500 mt-3">
              {isHi
                ? "सटीक कानूनी जानकारी के लिए कृपया आधिकारिक आदेश या अपने जिले के ड्रग इंस्पेक्टर से संपर्क करें।"
                : "Please refer to the official directive or your local Drug Inspector for exact district-specific requirements."}
            </p>
          </div>
        </section>

        {/* 6 FEATURES */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240]">
              {isHi
                ? "आपकी फार्मेसी वेबसाइट में क्या-क्या शामिल है"
                : "What your pharmacy website includes"}
            </h2>
            <div className="w-16 h-1 bg-emerald-600 rounded-full mx-auto mt-3 mb-3" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Pill,
                title: isHi ? "मेडिकल स्टोर प्रोफाइल" : "Your Pharmacy Profile",
                desc: isHi
                  ? "स्टोर का नाम, पूरा पता, समय, फोन नंबर और हर पेज पर स्टोर का अपना फुटर।"
                  : "Store name, full licensed address, timings, tap-to-call phone number, and dedicated store footer on every page.",
              },
              {
                icon: FileText,
                title: isHi ? "ड्रग लाइसेंस विवरण" : "Drug Licence Details",
                desc: isHi
                  ? "फॉर्म 20 और फॉर्म 21 लाइसेंस नंबर और धारक का नाम साफ टेक्स्ट में।"
                  : "Clear plain-text Form 20 & Form 21 licence numbers and licence holder name — no blurry certificate scans needed.",
              },
              {
                icon: UserCheck,
                title: isHi ? "पंजीकृत फार्मासिस्ट" : "Pharmacist Information",
                desc: isHi
                  ? "फार्मासिस्ट का नाम, योग्यता, UPPC रजिस्ट्रेशन नंबर और पासपोर्ट फोटो बॉक्स।"
                  : "Appointed registered pharmacist's full name, qualification, UPPC registration number, and passport photo frame.",
              },
              {
                icon: Search,
                title: isHi ? "दवा स्टॉक खोज (सर्च)" : "Searchable Medicine Stock",
                desc: isHi
                  ? "ब्रांड, जेनेरिक सॉल्ट या कंपनी से तुरंत खोजें — बिना किसी PDF डाउनलोड के।"
                  : "Fast live search by brand name, generic salt, or company with 'Stock Last Updated' weekly date stamp (no PDFs).",
              },
              {
                icon: QrCode,
                title: isHi ? "असली काउंटर QR कोड" : "Real Counter QR Code",
                desc: isHi
                  ? "आपकी लाइव वेबसाइट के लिए तुरंत स्कैन होने वाला QR कोड और प्रिंटेबल पोस्टर।"
                  : "Auto-generated scannable QR code matching your live website link — print the A4 standee or download high-res PNG.",
              },
              {
                icon: Smartphone,
                title: isHi ? "मोबाइल फ्रेंडली और द्विभाषी" : "Mobile Friendly & Bilingual",
                desc: isHi
                  ? "हर स्मार्टफोन और कंप्यूटर पर शानदार डिज़ाइन + हिन्दी/इंग्लिश बटन।"
                  : "Looks premium on every smartphone, tablet, and desktop with instant English / हिन्दी toggle.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-300 hover:shadow-md transition"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-[#0A2240] text-base">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* MARG / EXCEL SECTION */}
        <section className="bg-emerald-50/70 border-y border-emerald-100 py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <span className="inline-block px-3 py-1 rounded-full bg-white text-emerald-800 border border-emerald-200 text-xs font-bold mb-3">
                  {isHi
                    ? "Marg ERP, Vyapar या Tally उपयोग करते हैं?"
                    : "Already using Marg ERP, Vyapar or Tally?"}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240]">
                  {isHi
                    ? "मिनटों में अपनी दवा स्टॉक लिस्ट अपलोड करें"
                    : "Import your medicine stock in minutes"}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  {isHi
                    ? "सैकड़ों दवाइयों को हाथ से टाइप करने की ज़रूरत नहीं। अपनी Excel (.xlsx/.xls) या CSV फाइल सीधे अपलोड करें — या नीचे से खाली Excel टेम्पलेट डाउनलोड करके एंट्री करें।"
                    : "No need to type hundreds of medicines manually. Export your stock from Marg, Vyapar, or Tally — or download our blank Excel sheet, enter your medicines, and upload it right in the registration form below."}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="/api/template?format=xlsx"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-sm transition"
                  >
                    <Download className="w-4 h-4" />
                    {isHi ? "खाली Excel (.xlsx) डाउनलोड" : "Download Blank Excel (.xlsx)"}
                  </a>
                  <a
                    href="/api/template?format=csv"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs sm:text-sm font-bold transition"
                  >
                    <Download className="w-4 h-4" />
                    {isHi ? "खाली CSV डाउनलोड" : "Download Blank CSV"}
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-md">
                  <div className="flex items-center justify-between gap-2 text-center">
                    <div className="flex-1 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <Building2 className="w-6 h-6 text-[#0A2240] mx-auto mb-1" />
                      <div className="text-xs font-bold text-[#0A2240]">Marg / ERP</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="flex-1 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                      <FileSpreadsheet className="w-6 h-6 text-emerald-700 mx-auto mb-1" />
                      <div className="text-xs font-bold text-emerald-800">XLSX / CSV</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="flex-1 p-3 rounded-xl bg-emerald-700 text-white">
                      <QrCode className="w-6 h-6 mx-auto mb-1" />
                      <div className="text-xs font-bold">{isHi ? "लाइव साइट" : "Live Site"}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6 STEPS */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240]">
              {isHi
                ? "6 आसान चरणों में अपनी वेबसाइट बनाएं"
                : "Get your pharmacy website in 6 simple steps"}
            </h2>
            <div className="w-16 h-1 bg-emerald-600 rounded-full mx-auto mt-3" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(isHi
              ? [
                  ["1", "फार्मेसी रजिस्टर करें", "नाम, शहर, फोन और प्लान चुनें।"],
                  ["2", "लाइसेंस व फार्मासिस्ट विवरण", "फॉर्म 20/21 और UPPC नंबर भरें।"],
                  ["3", "खाली Excel डाउनलोड करें", "अपनी दवाइयों की एंट्री के लिए टेम्पलेट लें।"],
                  ["4", "स्टॉक फाइल अपलोड करें", "Excel / CSV फाइल फॉर्म में ही जोड़ें।"],
                  ["5", "वेबसाइट तुरंत लाइव", "मोबाइल फ्रेंडली पेज व स्टोर फुटर तैयार।"],
                  ["6", "काउंटर QR प्रिंट करें", "बिलिंग काउंटर पर लगाएं।"],
                ]
              : [
                  ["1", "Register Your Pharmacy", "Enter store name, city, phone number, and plan."],
                  ["2", "Add Licence & Pharmacist Details", "Type Form 20 / 21 licence numbers and UPPC reg. number."],
                  ["3", "Download Blank Excel (Optional)", "Use our blank .xlsx sheet or export from Marg ERP."],
                  ["4", "Upload Your Medicine File", "Attach Excel / CSV right in the registration form."],
                  ["5", "Your Website Goes Live", "Instant mobile-friendly portal with store footer & search."],
                  ["6", "Print Your Counter QR Code", "Scan-ready bilingual poster for your billing counter."],
                ]
            ).map(([num, title, desc]) => (
              <div
                key={num}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-4"
              >
                <span className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-sm flex items-center justify-center shrink-0">
                  {num}
                </span>
                <div>
                  <h3 className="font-bold text-[#0A2240] text-sm sm:text-base">{title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* BOUNDARY CARD */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="rounded-3xl bg-amber-50 border-2 border-amber-400/80 shadow-sm p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-amber-950 font-extrabold text-lg mb-5">
              <div className="w-9 h-9 rounded-xl bg-amber-200/80 text-amber-800 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              {isHi ? "यह सेवा क्या नहीं है" : "What this service is not"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm">
                <div className="font-bold text-slate-900">
                  {isHi ? "ऑनलाइन फार्मेसी नहीं" : "Not an online pharmacy"}
                </div>
                <p className="text-slate-600 mt-1.5 text-xs leading-relaxed">
                  {isHi
                    ? "इस वेबसाइट से दवा की ऑनलाइन बिक्री या होम डिलीवरी नहीं होती।"
                    : "Your website shows statutory information only. Customers cannot order or pay for medicines online."}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm">
                <div className="font-bold text-slate-900">
                  {isHi ? "सरकारी सेवा नहीं" : "Not a government service"}
                </div>
                <p className="text-slate-600 mt-1.5 text-xs leading-relaxed">
                  {isHi
                    ? "यह एक निजी सॉफ्टवेयर सेवा है, FSDA द्वारा संचालित या प्रमाणित नहीं।"
                    : "DawaUP is a private software platform. It is not run, approved, or certified by the UP FSDA."}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm">
                <div className="font-bold text-slate-900">
                  {isHi ? "केवल लाइसेंस प्राप्त स्टोर" : "Only for licensed pharmacies"}
                </div>
                <p className="text-slate-600 mt-1.5 text-xs leading-relaxed">
                  {isHi
                    ? "वेबसाइट के लिए वैध ड्रग लाइसेंस और पंजीकृत फार्मासिस्ट होना ज़रूरी है।"
                    : "You need a valid Drug Licence and appointed registered pharmacist to publish your store website."}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING (Restored Exact Old 3-Tier Transparent Annual Plans) */}
        <section id="pricing" className="bg-slate-50 border-y border-slate-200 py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {isHi ? "पारदर्शी वार्षिक प्लान" : "Transparent Annual Plans"}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                {isHi
                  ? "सभी समावेशी वार्षिक पैकेज। कोई छुपा शुल्क नहीं।"
                  : "All-inclusive yearly packages. No hidden charges or billing software lock-in."}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {/* Tier 1 */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {isHi ? "टियर 1 • बेसिक अनुपालन" : "Tier 1 • Basic Compliance"}
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    Retail Starter
                  </h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">
                      ₹2,999
                    </span>
                    <span className="text-sm text-slate-500 font-medium">
                      / {isHi ? "वर्ष" : "year"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {isHi
                      ? "नवीनीकरण: दूसरे वर्ष से ₹1,499/वर्ष"
                      : "Renewal: ₹1,499/year from Year 2"}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "ब्रांडेड सबडोमेन/पाथ + SSL" : "Branded subdomain/path + SSL"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "फॉर्म 20/21 लाइसेंस व फार्मासिस्ट कार्ड" : "Form 20/21 licence & pharmacist card"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "हर रविवार व्हाट्सएप अनुपालन रिमाइंडर" : "Weekly WhatsApp compliance reminder"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "प्रिंटेबल A4 काउंटर QR PDF/PNG" : "Printable A4 Counter QR PDF/PNG"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "उसी दिन लाइव (4 घंटे के अंदर)" : "Same-day go-live (under 4 hrs)"}
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectPlan("starter")}
                  className="mt-8 block w-full text-center py-3 rounded-xl border border-emerald-700 text-emerald-700 hover:bg-emerald-50 font-semibold text-sm transition"
                >
                  {isHi ? "Retail Starter चुनें" : "Choose Retail Starter"}
                </button>
              </div>

              {/* Tier 2 */}
              <div className="bg-white rounded-2xl border-2 border-emerald-600 p-6 sm:p-8 flex flex-col justify-between shadow-lg relative">
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-emerald-700 text-white text-xs font-bold tracking-wide uppercase shadow">
                  {isHi ? "सबसे लोकप्रिय" : "Most Popular"}
                </span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    {isHi ? "टियर 2 • साप्ताहिक ऑटोमेशन" : "Tier 2 • Weekly Automation"}
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    Retail Auto-Sync
                  </h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">
                      ₹5,999
                    </span>
                    <span className="text-sm text-slate-500 font-medium">
                      / {isHi ? "वर्ष" : "year"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {isHi
                      ? "नवीनीकरण: ₹4,999/वर्ष • अपना .in डोमेन शामिल"
                      : "Renewal: ₹4,999/year • Includes own .in domain"}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>
                      <span>
                        {isHi ? (
                          "स्टोर के नाम से खुद का .in डोमेन"
                        ) : (
                          <>
                            Dedicated{" "}
                            <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">
                              .in
                            </code>{" "}
                            domain in store&apos;s name
                          </>
                        )}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>{" "}
                      <span>{isHi ? "हिन्दी + इंग्लिश द्विभाषी टॉगल" : "Hindi + English bilingual toggle"}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>{" "}
                      <span>{isHi ? "Marg / Vyapar / Tally CSV व Excel पार्सर" : "Marg / Vyapar / Tally CSV stock parser"}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>{" "}
                      <span>{isHi ? "मैनेज्ड व्हाट्सएप अपडेट सपोर्ट" : "Managed WhatsApp fallback upload"}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>{" "}
                      <span>{isHi ? "प्रिंटेबल A4 QR" : "Printable A4 QR"}</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectPlan("autosync")}
                  className="mt-8 block w-full text-center py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm shadow transition"
                >
                  {isHi ? "Retail Auto-Sync चुनें" : "Choose Retail Auto-Sync"}
                </button>
              </div>

              {/* Tier 3 */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {isHi ? "टियर 3 • पूर्ण PTR / PTC सूट" : "Tier 3 • Full PTR / PTC Suite"}
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    Hospital Enterprise
                  </h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">
                      ₹14,999
                    </span>
                    <span className="text-sm text-slate-500 font-medium">
                      / {isHi ? "वर्ष" : "year"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {isHi
                      ? "नवीनीकरण: ₹11,999/वर्ष • अस्पताल व नर्सिंग होम"
                      : "Renewal: ₹11,999/year • For Hospitals & Nursing Homes"}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "निर्माता, ब्रांड और जेनेरिक सॉल्ट" : "Mandatory Manufacturer, Brand & Generic Salt"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "पब्लिक PTR (खरीद) व PTC (मरीज) दरें" : "Public PTR (Purchase) & PTC (Patient) rates"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "CSV/HMS सिंक + डाउनलोड योग्य ऑडिट लॉग" : "CSV/HMS sync + downloadable audit logs"}
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="text-emerald-600 font-bold">✓</span>{" "}
                      {isHi ? "प्राथमिकता अनुपालन सपोर्ट" : "Dedicated priority compliance support"}
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectPlan("enterprise")}
                  className="mt-8 block w-full text-center py-3 rounded-xl border border-slate-800 text-slate-900 hover:bg-slate-100 font-semibold text-sm transition"
                >
                  {isHi ? "Hospital Enterprise चुनें" : "Choose Hospital Enterprise"}
                </button>
              </div>
            </div>

            {/* Package-Wise Feature Comparison Table */}
            <div className="mt-10 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 sm:px-6 py-4 bg-slate-50 border-b border-slate-200">
                <h3 className="text-base font-extrabold text-[#0A2240]">
                  {isHi ? "प्लान के अनुसार फीचर्स की तुलना" : "Compare Plan Features"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi
                    ? "देखें कि हर पैकेज में कौन-कौन सी सुविधाएँ मिलती हैं।"
                    : "Exact features included in each annual package."}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[#0A2240]">
                      <th className="py-3.5 px-4 sm:px-5 font-extrabold min-w-[180px]">
                        {isHi ? "सुविधा / फीचर" : "Feature"}
                      </th>
                      <th className="py-3.5 px-4 font-extrabold min-w-[165px]">
                        Retail Starter
                        <span className="block text-[11px] font-semibold text-slate-500">
                          ₹2,999 / yr
                        </span>
                      </th>
                      <th className="py-3.5 px-4 font-extrabold min-w-[175px] bg-emerald-50/70 text-emerald-900">
                        Retail Auto-Sync
                        <span className="block text-[11px] font-semibold text-emerald-700">
                          ₹5,999 / yr
                        </span>
                      </th>
                      <th className="py-3.5 px-4 font-extrabold min-w-[185px]">
                        Hospital Enterprise
                        <span className="block text-[11px] font-semibold text-slate-500">
                          ₹14,999 / yr
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {(
                      [
                        [
                          isHi ? "हिन्दी / इंग्लिश टॉगल" : "Hindi / English Toggle",
                          isHi ? "बंद (केवल इंग्लिश)" : "Hidden (English only)",
                          isHi ? "✓ चालू" : "✓ Enabled",
                          isHi ? "✓ चालू" : "✓ Enabled",
                        ],
                        [
                          isHi ? "दवा सूची के कॉलम" : "Medicine Table Columns",
                          "Brand, Salt, MRP, Status",
                          "Brand, Salt, MRP, Status",
                          isHi
                            ? "✓ पूर्ण: Brand, Salt, Mfg, PTR, PTC, MRP, Status"
                            : "✓ Full: Brand, Salt, Mfg, PTR, PTC, MRP, Status",
                        ],
                        [
                          isHi ? "ओनर लॉगिन पोर्टल (6-डिजिट PIN)" : "Owner Login Portal (6-Digit PIN)",
                          isHi ? "लॉक (अपग्रेड बैनर)" : "Locked (Upgrade to Auto-Sync)",
                          isHi ? "✓ चालू" : "✓ Enabled",
                          isHi ? "✓ चालू" : "✓ Enabled",
                        ],
                        [
                          isHi ? "Excel / CSV स्टॉक अपलोड" : "Excel / CSV Stock Upload",
                          isHi ? "लॉक (अपग्रेड विकल्प)" : "Locked (Upgrade option)",
                          isHi
                            ? "✓ अनलॉक (Marg / Vyapar / Tally • 3 मोड)"
                            : "✓ Unlocked (Marg / Vyapar / Tally • 3 modes)",
                          isHi
                            ? "✓ अनलॉक (Marg / Vyapar / Tally • 3 मोड)"
                            : "✓ Unlocked (Marg / Vyapar / Tally • 3 modes)",
                        ],
                        [
                          isHi ? "डोमेन व SSL" : "Domain & SSL",
                          isHi ? "सबडोमेन / पाथ + SSL" : "Branded subdomain/path + SSL",
                          isHi ? "✓ अपना .in डोमेन + SSL" : "✓ Dedicated .in domain + SSL",
                          isHi ? "✓ अपना .in डोमेन + हाई-स्पीड SSL" : "✓ Dedicated .in domain + high-speed SSL",
                        ],
                        [
                          isHi ? "ऑडिट लॉग्स (CSV)" : "Compliance Audit Logs",
                          "—",
                          isHi ? "स्टैंडर्ड टाइमस्टैम्प" : "Auto update timestamp",
                          isHi ? "✓ ऑडिट-रेडी CSV एक्सपोर्ट" : "✓ Audit-ready CSV export",
                        ],
                        [
                          isHi ? "काउंटर QR किट" : "Counter QR Kit",
                          isHi ? "प्रिंटेबल PDF (A4 + स्टीकर)" : "Printable PDF (A4 + sticker)",
                          isHi ? "प्रिंटेबल A4 QR" : "Printable A4 QR",
                          isHi ? "प्रिंटेबल A4 QR" : "Printable A4 QR",
                        ],
                        [
                          isHi ? "लाइव होने का समय" : "Go-Live Turnaround",
                          isHi ? "उसी दिन (4 घंटे के अंदर)" : "Same day (under 4 hrs)",
                          isHi ? "24 घंटे में" : "Within 24 hrs",
                          isHi ? "48–72 घंटे में" : "48–72 hrs",
                        ],
                      ] as const
                    ).map(([feature, t1, t2, t3]) => (
                      <tr key={feature} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 sm:px-5 font-semibold text-slate-900">
                          {feature}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{t1}</td>
                        <td className="py-3 px-4 text-xs font-semibold text-emerald-900 bg-emerald-50/40">
                          {t2}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-800">
                          {t3}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* REGISTRATION FORM */}
        <section id="register" className="bg-[#0A2240] py-14 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <OnboardingForm selectedPlan={selectedPlan} planTrigger={planTrigger} />
          </div>
        </section>

        {/* FAQs */}
        <section id="faqs" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240]">
              {isHi ? "अक्सर पूछे जाने वाले सवाल" : "Frequently Asked Questions"}
            </h2>
            <div className="w-16 h-1 bg-emerald-600 rounded-full mx-auto mt-3" />
          </div>
          <FaqAccordion />
        </section>

        {/* CONTACT */}
        <section id="contact" className="bg-emerald-50/70 border-t border-emerald-100 py-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-3xl border border-emerald-200 shadow-md p-6 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240]">
                  {isHi ? "कोई सवाल है? हम मदद के लिए तैयार हैं।" : "Have a question? We're here to help."}
                </h2>
                <p className="text-sm text-slate-600 mt-2 max-w-xl">
                  {isHi
                    ? "रजिस्ट्रेशन, Excel/Marg स्टॉक अपलोड या QR प्रिंटिंग के लिए हिन्दी या इंग्लिश में तुरंत सहायता पाएं।"
                    : "Get instant assistance in Hindi or English for pharmacy registration, Excel/Marg stock uploads, custom domains, or Counter QR printing."}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-bold text-[#0A2240]">
                  <a
                    href={`tel:${AGENCY_WHATSAPP_DISPLAY.replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-2 hover:text-emerald-700"
                  >
                    <Phone className="w-4 h-4 text-emerald-700" />
                    {AGENCY_WHATSAPP_DISPLAY}
                  </a>
                </div>
              </div>
              <a
                href={buildAgencyWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm sm:text-base shadow-lg transition"
              >
                <MessageCircle className="w-5 h-5 fill-current" />
                {isHi ? "व्हाट्सएप पर चैट करें" : "Chat on WhatsApp"}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Polished Dark Navy Gradient Footer */}
      <footer
        className="text-slate-200 border-t border-emerald-500/30"
        style={{
          background:
            "linear-gradient(135deg, #061529 0%, #0A2240 55%, #07332b 100%)",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/15">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-3">
              <div className="inline-flex flex-col items-start gap-1.5">
                <div className="bg-white rounded-xl px-3 py-2 shadow-md inline-flex items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/dawaup-logo-white.png"
                    alt="DawaUP"
                    className="h-8 w-auto object-contain"
                  />
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  {isHi ? "FSDA फार्मेसी वेबसाइट" : "By KDN Creative Solutions"}
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
                {isHi
                  ? "उत्तर प्रदेश के रिटेल मेडिकल स्टोर्स और अस्पताल फार्मेसियों के लिए मोबाइल फ्रेंडली पब्लिक डिस्क्लोज़र वेबसाइट और काउंटर QR समाधान।"
                  : "Mobile-friendly public disclosure websites, Excel stock sync, and printable Counter QR standees for Uttar Pradesh retail & hospital pharmacies."}
              </p>
              <a
                href={buildAgencyWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold shadow-md transition"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                {isHi ? "व्हाट्सएप सपोर्ट" : "WhatsApp Support"}
              </a>
            </div>

            {/* Product Links */}
            <div className="lg:col-span-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-3.5">
                {isHi ? "लिंक" : "Product"}
              </div>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li>
                  <a href="#features" className="hover:text-white transition">
                    {isHi ? "विशेषताएँ" : "Features"}
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-white transition">
                    {isHi ? "कैसे काम करता है" : "How it works"}
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-white transition">
                    {isHi ? "कीमत" : "Pricing"}
                  </a>
                </li>
                <li>
                  <a href="#faqs" className="hover:text-white transition">
                    {isHi ? "सवाल-जवाब" : "FAQs"}
                  </a>
                </li>
              </ul>
            </div>

            {/* Demos & Downloads */}
            <div className="lg:col-span-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-3.5">
                {isHi ? "डेमो और डाउनलोड" : "Demos & Files"}
              </div>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li>
                  <Link
                    href="/shree-ganesh-medical"
                    className="hover:text-white transition inline-flex items-center gap-1.5"
                  >
                    {isHi ? "रिटेल डेमो" : "Retail Demo"}
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/arogya-hospital-pharmacy"
                    className="hover:text-white transition inline-flex items-center gap-1.5"
                  >
                    {isHi ? "अस्पताल डेमो" : "Hospital Demo"}
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </Link>
                </li>
                <li>
                  <a
                    href="/api/template?format=xlsx"
                    className="hover:text-white transition"
                  >
                    {isHi ? "खाली Excel टेम्पलेट" : "Blank Excel (.xlsx)"}
                  </a>
                </li>
                <li>
                  <a
                    href="/api/template?format=csv"
                    className="hover:text-white transition"
                  >
                    {isHi ? "खाली CSV टेम्पलेट" : "Blank CSV"}
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Details (KDN Creative Solutions) */}
            <div className="lg:col-span-4">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-3.5">
                {isHi ? "संपर्क करें" : "Contact"}
              </div>
              <ul className="space-y-3 text-xs sm:text-sm">
                <li>
                  <a
                    href="mailto:kdncreativesolutions@gmail.com"
                    className="flex items-center gap-2.5 text-slate-200 hover:text-white transition"
                  >
                    <span className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-emerald-400 shrink-0">
                      <Mail className="w-4 h-4" />
                    </span>
                    <span className="font-semibold break-all">
                      kdncreativesolutions@gmail.com
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href="tel:+919427180139"
                    className="flex items-center gap-2.5 text-white hover:text-emerald-300 transition"
                  >
                    <span className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-base shrink-0">
                      🇮🇳
                    </span>
                    <span className="font-extrabold tracking-wide">
                      +91 9427180139
                    </span>
                  </a>
                </li>
                <li className="flex items-start gap-2.5 text-slate-300">
                  <span className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <span className="leading-relaxed text-xs sm:text-[13px]">
                    Shayona City, R C Technical Road,
                    <br />
                    Ghatlodia, Ahmedabad, 380061
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 pb-16 sm:pb-6 sm:pr-20 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <p className="text-[11px] text-slate-400 max-w-2xl leading-relaxed">
              {isHi
                ? "अस्वीकरण: DawaUP एक निजी सेवा है। यह FSDA या किसी सरकारी विभाग द्वारा संचालित या प्रमाणित नहीं है।"
                : "Disclaimer: DawaUP is a private service. It is not operated, approved, or certified by the Food Safety and Drug Administration (FSDA) or any government authority."}
            </p>
            <div className="text-[11px] text-slate-400 font-semibold shrink-0 space-y-1">
              <p>
                {isHi ? "डेवलप किया गया: " : "Developed by "}
                <a
                  href="https://www.kdncreativesolutions.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition"
                >
                  KDN Creative Solutions
                </a>
              </p>
              <p>© {new Date().getFullYear()} KDN Creative Solutions. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>

      <WhatsAppFloat />
    </div>
  );
}
