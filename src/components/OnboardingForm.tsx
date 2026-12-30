"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";

interface OnboardingResult {
  shop: {
    slug: string;
    name: string;
    form_20: string;
    form_21: string;
  };
  liveUrl: string;
  subdomainUrl: string;
  whatsappMessage: string;
}

export function OnboardingForm() {
  const [form, setForm] = useState({
    store_name: "",
    shop_type: "retail",
    template: "emerald",
    plan_tier: "autosync",
    phone: "",
    form_20: "",
    form_21: "",
    owner_name: "",
    pharmacist_name: "",
    uppc_reg_no: "",
    address: "",
    city: "",
    consent_accepted: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<OnboardingResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.consent_accepted) {
      setError("Please confirm pharmacist consent and data accuracy.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create pharmacy website.");
        return;
      }
      setResult(data as OnboardingResult);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyWhatsApp() {
    if (!result) return;
    await navigator.clipboard.writeText(result.whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
      <div className="bg-emerald-700 px-6 py-5 text-white">
        <h2 className="text-xl sm:text-2xl font-bold">
          Create Your Shop Website Dynamically
        </h2>
        <p className="text-emerald-100 text-sm mt-1">
          Submit your pharmacy details below — your live compliance portal,
          database entry, and scannable QR code are generated immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Store / Hospital Pharmacy Name *
            </label>
            <input
              type="text"
              required
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              placeholder="e.g. Sharma Medical Store"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Shop Type *
            </label>
            <select
              value={form.shop_type}
              onChange={(e) => setForm({ ...form, shop_type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
            >
              <option value="retail">Retail Medical Store</option>
              <option value="hospital">
                Hospital Pharmacy (Includes PTR/PTC)
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Template Style *
            </label>
            <select
              value={form.template}
              onChange={(e) => setForm({ ...form, template: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
            >
              <option value="emerald">Clean Medical Emerald</option>
              <option value="navy">Classic Hospital Navy</option>
              <option value="minimal">Minimal 4G Fast (Compact)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Plan Tier *
            </label>
            <select
              value={form.plan_tier}
              onChange={(e) => setForm({ ...form, plan_tier: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
            >
              <option value="budget">Town Budget Starter — ₹1,499/yr</option>
              <option value="starter">Retail Starter — ₹2,999/yr</option>
              <option value="autosync">Retail Auto-Sync — ₹5,999/yr</option>
              <option value="enterprise">Hospital Enterprise — ₹14,999/yr</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98390 12345"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              City / Town
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Lucknow, Varanasi, Agra"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Drug Licence (Form 20 / 20B) *
            </label>
            <input
              type="text"
              required
              value={form.form_20}
              onChange={(e) => setForm({ ...form, form_20: e.target.value })}
              placeholder="e.g. UP32/20/2026/004821"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Drug Licence (Form 21 / 21B) *
            </label>
            <input
              type="text"
              required
              value={form.form_21}
              onChange={(e) => setForm({ ...form, form_21: e.target.value })}
              placeholder="e.g. UP32/21/2026/004822"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Licence Holder / Owner Name *
            </label>
            <input
              type="text"
              required
              value={form.owner_name}
              onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              placeholder="e.g. Rajesh Kumar Sharma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Registered Pharmacist Name *
            </label>
            <input
              type="text"
              required
              value={form.pharmacist_name}
              onChange={(e) =>
                setForm({ ...form, pharmacist_name: e.target.value })
              }
              placeholder="e.g. Amit Verma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              UPPC Registration Number *
            </label>
            <input
              type="text"
              required
              value={form.uppc_reg_no}
              onChange={(e) =>
                setForm({ ...form, uppc_reg_no: e.target.value })
              }
              placeholder="e.g. UPPC-84729"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Full Licensed Premises Address *
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Shop No. 12, Hazratganj, Lucknow, UP - 226001"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.consent_accepted}
            onChange={(e) =>
              setForm({ ...form, consent_accepted: e.target.checked })
            }
            className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
          />
          <span>
            I confirm that the registered pharmacist has consented to public
            display of their name, UPPC number, and photo, and the licence
            holder is responsible for accuracy of displayed stock &amp; prices.
          </span>
        </label>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Saved directly to database with instant dynamic slug &amp; QR code.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-7 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm shadow transition inline-flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Generate Live Shop Website →
          </button>
        </div>
      </form>

      {result && (
        <div className="bg-emerald-50 border-t border-emerald-200 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="bg-white p-2.5 rounded-2xl border-2 border-emerald-700 shadow-sm shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/qr?url=${encodeURIComponent(result.liveUrl)}&format=svg`}
                alt="Generated Shop QR Code"
                className="w-28 h-28"
              />
            </div>
            <div className="flex-1 w-full">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-lg">
                <Check className="w-5 h-5 text-emerald-600" />
                Live Website Created for {result.shop.name}!
              </div>
              <p className="text-xs sm:text-sm text-emerald-800 mt-1">
                Dynamic path:{" "}
                <code className="bg-white px-2 py-0.5 rounded border border-emerald-200 font-mono text-xs font-semibold">
                  /{result.shop.slug}
                </code>{" "}
                • Production subdomain ready:{" "}
                <span className="font-mono text-xs">{result.subdomainUrl}</span>
              </p>

              <div className="mt-3 bg-white rounded-xl border border-emerald-200 p-3.5">
                <div className="text-[11px] font-semibold text-slate-500 uppercase mb-1">
                  Ready-to-Copy WhatsApp Confirmation
                </div>
                <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {result.whatsappMessage}
                </pre>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={copyWhatsApp}
                  className="px-4 py-2.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-semibold text-xs sm:text-sm transition inline-flex items-center gap-1.5"
                >
                  {copied ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copied ? "Copied!" : "Copy WhatsApp Message"}
                </button>
                <Link
                  href={`/${result.shop.slug}`}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm shadow transition inline-flex items-center gap-1.5"
                >
                  Open Live Shop Page
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
