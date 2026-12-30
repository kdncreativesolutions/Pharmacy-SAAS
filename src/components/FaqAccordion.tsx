"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Does the UP FSDA require my pharmacy to have a website?",
    a: "The UP Government press release of 24 November 2026 states that the FSDA order dated 01 October 2026 asks pharmacies across Uttar Pradesh to maintain a public website showing licence, registered pharmacist, and weekly stock details. For your exact obligations, please verify with your local Drug Inspector.",
  },
  {
    q: "Can I import medicines directly from Marg ERP or Excel?",
    a: "Yes. Export your stock report from Marg, Vyapar, or Tally as an Excel (.xlsx / .xls) or CSV file and upload it. Columns are detected automatically. You can also download our blank Excel template, fill your medicines, and upload it in one click.",
  },
  {
    q: "How often should I update medicine stock?",
    a: "The directive asks for weekly stock availability updates. You can upload a fresh Excel/CSV file weekly or tap the 1-Click Confirm button when stock has not changed.",
  },
  {
    q: "What details will my pharmacy website show?",
    a: "Your pharmacy name, licence holder name, Form 20 & Form 21 drug licence numbers, full licensed premises address, timings, phone number, registered pharmacist name, UPPC registration number, photo, searchable medicine stock with 'Stock Last Updated' date, and a dedicated store footer.",
  },
  {
    q: "I don't use Marg software. Can I still upload stock?",
    a: "Yes! Download our blank Excel (.xlsx) or CSV template right inside the registration form, type or paste your medicine list, and upload it cleanly.",
  },
  {
    q: "Do I need to upload copies of my Drug Licence certificate?",
    a: "No. You only enter your licence numbers and details as text, plus a clear passport photo of your registered pharmacist.",
  },
  {
    q: "Can customers order or pay for medicines online on my website?",
    a: "No. Your website is strictly a public information disclosure portal. There is no cart, online ordering, payment gateway, or home delivery feature.",
  },
  {
    q: "How do I get my Counter QR Code?",
    a: "The moment your website is created, a real scannable QR code is generated for your exact live URL. Print the bilingual A4 Counter QR standee or download the PNG directly from your pharmacy page or Admin Panel.",
  },
  {
    q: "Can I change the color theme of my pharmacy website?",
    a: "Yes — we offer 6 professionally designed color themes (Classic Emerald, Hospital Navy, Modern Clinic Teal, Neighbourhood Saffron, Royal Care Indigo, and Minimal 4G Fast). Theme changes are managed securely from the Master Admin Panel so public visitors always see your clean final design.",
  },
  {
    q: "Is this an official government or FSDA-approved website?",
    a: "No. This is a private software service that helps licensed pharmacies publish their required public disclosure websites quickly. It is not run, approved, or certified by the UP FSDA.",
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition"
            >
              <span className="font-bold text-sm sm:text-base text-[#0A2240]">
                {item.q}
              </span>
              <ChevronDown
                className={`w-5 h-5 text-emerald-700 shrink-0 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
