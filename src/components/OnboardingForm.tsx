"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  MessageCircle,
  Upload,
  X,
} from "lucide-react";
import { buildAgencyWhatsAppUrl } from "@/lib/defaults";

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
  importedMedicines: number;
  uploadedFormat: string | null;
}

type FieldErrors = Partial<Record<string, string>>;

interface OnboardingFormProps {
  selectedPlan?: "starter" | "autosync" | "enterprise";
  planTrigger?: number;
}

export function OnboardingForm({ selectedPlan, planTrigger }: OnboardingFormProps) {
  const [form, setForm] = useState({
    store_name: "",
    shop_type: selectedPlan === "enterprise" ? "hospital" : "retail",
    plan_tier: selectedPlan || "starter",
    phone: "",
    email: "",
    form_20: "",
    form_21: "",
    owner_name: "",
    pharmacist_name: "",
    uppc_reg_no: "",
    address: "",
    city: "",
    consent_accepted: false,
  });
  const [planHighlight, setPlanHighlight] = useState(false);

  // Sync chosen pricing card plan & matching shop type automatically
  React.useEffect(() => {
    if (!selectedPlan) return;
    setForm((prev) => ({
      ...prev,
      plan_tier: selectedPlan,
      shop_type: selectedPlan === "enterprise" ? "hospital" : "retail",
    }));
    setPlanHighlight(true);
    const t = setTimeout(() => setPlanHighlight(false), 1800);
    return () => clearTimeout(t);
  }, [selectedPlan, planTrigger]);
  const [stockFile, setStockFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [result, setResult] = useState<OnboardingResult | null>(null);
  const [copied, setCopied] = useState(false);

  function setField(key: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (errorBanner) setErrorBanner("");
  }

  function validate(): FieldErrors {
    const errs: FieldErrors = {};
    if (form.store_name.trim().length < 2) {
      errs.store_name = "Please enter your pharmacy / medical store name.";
    }
    const phoneDigits = form.phone.replace(/[^0-9]/g, "");
    const normalizedPhone =
      phoneDigits.length === 12 && phoneDigits.startsWith("91")
        ? phoneDigits.slice(2)
        : phoneDigits.length === 11 && phoneDigits.startsWith("0")
          ? phoneDigits.slice(1)
          : phoneDigits;
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      errs.phone = "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = "Please enter a valid email address to receive your live website link.";
    }
    if (form.form_20.trim().length < 3) {
      errs.form_20 = "Please enter your Drug Licence Form 20 / 20B number.";
    }
    if (form.form_21.trim().length < 3) {
      errs.form_21 = "Please enter your Drug Licence Form 21 / 21B number.";
    }
    if (form.owner_name.trim().length < 2) {
      errs.owner_name = "Please enter the licence holder / owner full name.";
    }
    if (form.pharmacist_name.trim().length < 2) {
      errs.pharmacist_name = "Please enter the registered pharmacist's full name.";
    }
    if (form.uppc_reg_no.trim().length < 3) {
      errs.uppc_reg_no = "Please enter the UPPC registration number.";
    }
    if (form.address.trim().length < 8) {
      errs.address = "Please enter your full licensed premises address with PIN code.";
    }
    if (!form.consent_accepted) {
      errs.consent_accepted = "Please tick the consent box to publish your pharmacy details.";
    }
    if (stockFile) {
      const lower = stockFile.name.toLowerCase();
      if (
        !lower.endsWith(".xlsx") &&
        !lower.endsWith(".xls") &&
        !lower.endsWith(".csv")
      ) {
        errs.stock_file = "Only Excel (.xlsx, .xls) or CSV (.csv) files are allowed.";
      } else if (stockFile.size > 5 * 1024 * 1024) {
        errs.stock_file = "Medicine stock file must be smaller than 5 MB.";
      }
    }
    return errs;
  }

  function handleStockFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setStockFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".xlsx") &&
      !lower.endsWith(".xls") &&
      !lower.endsWith(".csv")
    ) {
      setFieldErrors((prev) => ({
        ...prev,
        stock_file: "Only Excel (.xlsx, .xls) or CSV (.csv) files are allowed.",
      }));
      e.target.value = "";
      return;
    }
    setStockFile(file);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.stock_file;
      return next;
    });
  }

  function handlePhotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview("");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        pharmacist_photo: "Only JPG, PNG, or WebP images are allowed.",
      }));
      e.target.value = "";
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        pharmacist_photo: "Profile photo must be smaller than 3 MB.",
      }));
      e.target.value = "";
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.pharmacist_photo;
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorBanner("");
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorBanner(
        `Please fix ${Object.keys(errs).length} required field${Object.keys(errs).length > 1 ? "s" : ""} highlighted in red below.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("store_name", form.store_name.trim());
      fd.append("shop_type", form.shop_type);
      fd.append("template", "emerald"); // Themes are managed strictly in Master Admin Panel
      fd.append("plan_tier", form.plan_tier);
      fd.append("phone", form.phone.trim());
      fd.append("email", form.email.trim().toLowerCase());
      fd.append("form_20", form.form_20.trim());
      fd.append("form_21", form.form_21.trim());
      fd.append("owner_name", form.owner_name.trim());
      fd.append("pharmacist_name", form.pharmacist_name.trim());
      fd.append("uppc_reg_no", form.uppc_reg_no.trim());
      fd.append("address", form.address.trim());
      fd.append("city", form.city.trim() || "Uttar Pradesh");
      fd.append("consent_accepted", String(form.consent_accepted));
      if (stockFile) {
        fd.append("stock_file", stockFile);
      }
      if (photoFile) {
        fd.append("pharmacist_photo", photoFile);
      }

      const res = await fetch("/api/onboarding", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || "Unable to create pharmacy website. Please check your details.");
        return;
      }
      setResult(data as OnboardingResult);
    } catch {
      setErrorBanner("Network error. Please check your internet connection and try again.");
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

  function inputClass(field: string) {
    return `w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition bg-white ${
      fieldErrors[field]
        ? "border-rose-500 ring-2 ring-rose-100 focus:border-rose-600"
        : "border-slate-300 focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
    }`;
  }

  const clientLiveUrl =
    result && typeof window !== "undefined"
      ? `${window.location.origin}/${result.shop.slug}`
      : result?.liveUrl || "";

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
      <div className="bg-gradient-to-r from-[#0A2240] to-emerald-800 px-6 sm:px-8 py-6 text-white">
        <div className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-semibold mb-2">
          1-Click Setup • Ready in Minutes
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold">
          Register Your Pharmacy &amp; Go Live
        </h2>
        <p className="text-emerald-100/90 text-sm mt-1">
          Fill your licence &amp; pharmacist details below and optionally upload
          your Excel / CSV medicine stock file.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-8 space-y-5">
        {errorBanner && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-semibold text-rose-700 flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Store / Hospital Pharmacy Name *
            </label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => setField("store_name", e.target.value)}
              placeholder="e.g. Sharma Medical Store"
              className={inputClass("store_name")}
            />
            {fieldErrors.store_name && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.store_name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Shop Type *
            </label>
            <select
              value={form.shop_type}
              onChange={(e) => setField("shop_type", e.target.value)}
              className={inputClass("shop_type")}
            >
              <option value="retail">Retail Medical Store</option>
              <option value="hospital">Hospital Pharmacy (PTR / PTC)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={form.phone}
              onKeyDown={(e) => {
                const allowed = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight", "Home", "End"];
                if (!allowed.includes(e.key) && !e.ctrlKey && !e.metaKey && !/^[0-9]$/.test(e.key)) {
                  e.preventDefault();
                }
              }}
              onPaste={(e) => {
                e.preventDefault();
                let digits = e.clipboardData.getData("text").replace(/[^0-9]/g, "");
                if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
                else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
                setField("phone", digits.slice(0, 10));
              }}
              onChange={(e) => {
                let digits = e.target.value.replace(/[^0-9]/g, "");
                if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
                setField("phone", digits.slice(0, 10));
              }}
              placeholder="e.g. 9839012345"
              className={inputClass("phone")}
            />
            {fieldErrors.phone ? (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.phone}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400">
                10-digit Indian mobile number only (no spaces or +91).
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Email Address (For Approval &amp; Live Link) *
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              placeholder="e.g. sharmamedical@gmail.com"
              className={inputClass("email")}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              City / District (UP)
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setField("city", e.target.value)}
              placeholder="e.g. Lucknow, Varanasi, Kanpur"
              className={inputClass("city")}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Drug Licence (Form 20 / 20B) *
            </label>
            <input
              type="text"
              value={form.form_20}
              onChange={(e) => setField("form_20", e.target.value)}
              placeholder="e.g. UP32/20/2026/004821"
              className={inputClass("form_20")}
            />
            {fieldErrors.form_20 && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.form_20}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Drug Licence (Form 21 / 21B) *
            </label>
            <input
              type="text"
              value={form.form_21}
              onChange={(e) => setField("form_21", e.target.value)}
              placeholder="e.g. UP32/21/2026/004822"
              className={inputClass("form_21")}
            />
            {fieldErrors.form_21 && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.form_21}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Licence Holder / Owner Name *
            </label>
            <input
              type="text"
              value={form.owner_name}
              onChange={(e) => setField("owner_name", e.target.value)}
              placeholder="e.g. Rajesh Kumar Sharma"
              className={inputClass("owner_name")}
            />
            {fieldErrors.owner_name && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.owner_name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Registered Pharmacist Name *
            </label>
            <input
              type="text"
              value={form.pharmacist_name}
              onChange={(e) => setField("pharmacist_name", e.target.value)}
              placeholder="e.g. Amit Verma"
              className={inputClass("pharmacist_name")}
            />
            {fieldErrors.pharmacist_name && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.pharmacist_name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              UPPC Registration Number *
            </label>
            <input
              type="text"
              value={form.uppc_reg_no}
              onChange={(e) => setField("uppc_reg_no", e.target.value)}
              placeholder="e.g. UPPC-84729"
              className={inputClass("uppc_reg_no")}
            />
            {fieldErrors.uppc_reg_no && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.uppc_reg_no}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Plan Selection
            </label>
            <select
              value={form.plan_tier}
              onChange={(e) => {
                const nextPlan = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  plan_tier: nextPlan as "starter" | "autosync" | "enterprise",
                  shop_type: nextPlan === "enterprise" ? "hospital" : prev.shop_type,
                }));
              }}
              className={`${inputClass("plan_tier")} ${
                planHighlight
                  ? "border-emerald-600 ring-4 ring-emerald-200 bg-emerald-50"
                  : ""
              }`}
            >
              <option value="starter">Retail Starter — ₹2,999 / year</option>
              <option value="autosync">Retail Auto-Sync — ₹5,999 / year</option>
              <option value="enterprise">Hospital Enterprise — ₹14,999 / year</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
              Full Licensed Premises Address *
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              placeholder="Shop No. 12, Main Market, Hazratganj, Lucknow, UP - 226001"
              className={inputClass("address")}
            />
            {fieldErrors.address && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.address}
              </p>
            )}
          </div>
        </div>

        {/* Pharmacist Profile Photo Upload (Optional) */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-2.5">
          <div className="text-sm font-bold text-slate-900">
            Pharmacist Passport Photo (Optional)
          </div>
          <p className="text-xs text-slate-600">
            Displayed on your pharmacy&apos;s UP FSDA disclosure card. JPG, PNG or WebP (max 3 MB).
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            {photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreview}
                alt="Pharmacist preview"
                className="w-16 h-20 rounded-xl object-cover border-2 border-emerald-500 shadow-sm shrink-0"
              />
            ) : (
              <div className="w-16 h-20 rounded-xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center text-[10px] font-bold text-slate-400 text-center px-1 shrink-0">
                No Photo
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:border-emerald-500 text-xs font-bold text-slate-800 cursor-pointer shadow-sm transition">
                <Upload className="w-3.5 h-3.5 text-emerald-700" />
                {photoFile ? "Change Photo" : "Upload Profile Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />
              </label>
              {photoFile && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoPreview("");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold"
                >
                  <X className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
          {fieldErrors.pharmacist_photo && (
            <p className="text-xs font-medium text-rose-600">
              {fieldErrors.pharmacist_photo}
            </p>
          )}
        </div>

        {/* Medicine Excel / CSV Upload Box + Blank Template Download */}
        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                Upload Medicine Stock (Excel / CSV — Optional)
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Download our blank Excel sheet, fill your medicines, and upload
                it here — or upload your direct Marg / Vyapar / Tally export.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <a
                href="/api/template?format=xlsx"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold shadow-sm transition"
              >
                <Download className="w-3.5 h-3.5" />
                Blank Excel (.xlsx)
              </a>
              <a
                href="/api/template?format=csv"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold shadow-sm transition"
              >
                <Download className="w-3.5 h-3.5" />
                Blank CSV
              </a>
            </div>
          </div>

          <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white border-2 border-dashed border-emerald-300 hover:border-emerald-500 transition cursor-pointer">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                  {stockFile
                    ? stockFile.name
                    : "Choose Excel (.xlsx, .xls) or CSV file"}
                </div>
                <div className="text-[11px] text-slate-500">
                  {stockFile
                    ? `${(stockFile.size / 1024).toFixed(1)} KB ready to import`
                    : "Optional — if skipped, your medicine list will stay blank until you upload Excel/CSV."}
                </div>
              </div>
            </div>
            {stockFile ? (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setStockFile(null);
                }}
                className="self-start sm:self-center p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Remove selected file"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span className="text-xs font-bold text-emerald-700 shrink-0">
                Browse →
              </span>
            )}
            <input
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              onChange={handleStockFileChange}
              className="hidden"
            />
          </label>
          {fieldErrors.stock_file && (
            <p className="text-xs font-medium text-rose-600">
              {fieldErrors.stock_file}
            </p>
          )}
        </div>

        {/* Consent Checkbox */}
        <div>
          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={form.consent_accepted}
              onChange={(e) => setField("consent_accepted", e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4"
            />
            <span>
              I confirm that the registered pharmacist has consented to display
              their name, UPPC registration number, and photo publicly, and the
              licence holder is responsible for the accuracy of published data.
            </span>
          </label>
          {fieldErrors.consent_accepted && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {fieldErrors.consent_accepted}
            </p>
          )}
        </div>

        {/* Submit Actions */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
          <a
            href={buildAgencyWhatsAppUrl("Namaste! I need help registering my pharmacy website.")}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs sm:text-sm font-semibold transition"
          >
            <MessageCircle className="w-4 h-4" />
            Send Details on WhatsApp
          </a>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Create My Website Now →
          </button>
        </div>
      </form>

      {/* Success Card — Pending Admin Approval (NO live URL / QR before approval) */}
      {result && (
        <div className="bg-emerald-50 border-t-2 border-emerald-400 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Check className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold uppercase mb-2">
                Pending Admin Approval
              </div>
              <h3 className="text-emerald-950 font-extrabold text-lg sm:text-xl leading-tight">
                Your website details have been shared successfully!
              </h3>
              <p className="text-xs sm:text-sm text-emerald-900 mt-1.5 leading-relaxed">
                Thank you for registering <strong>{result.shop.name}</strong>. Our
                team is reviewing your details — <strong>after approval, your
                pharmacy website and Counter QR code will go live.</strong>
              </p>

              <div className="mt-4 bg-white rounded-2xl border border-emerald-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 font-semibold">Pharmacy Name</span>
                  <div className="font-bold text-slate-900 mt-0.5">{result.shop.name}</div>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Drug Licence</span>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {result.shop.form_20} / {result.shop.form_21}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Medicines Uploaded</span>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {result.importedMedicines > 0
                      ? `${result.importedMedicines} medicines (${result.uploadedFormat || "Uploaded"})`
                      : "None (Blank — can upload anytime)"}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold">Status</span>
                  <div className="font-bold text-amber-700 mt-0.5">
                    Under Review (Not Live Yet)
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={buildAgencyWhatsAppUrl(
                    `Namaste! I just submitted my pharmacy details for *${result.shop.name}* (Licence: ${result.shop.form_20}). Please approve my website.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs sm:text-sm shadow transition inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  Chat on WhatsApp for Fast Approval
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setStockFile(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs sm:text-sm transition"
                >
                  Submit Another Pharmacy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
