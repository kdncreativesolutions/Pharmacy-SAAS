import { PLAN_META } from "./defaults";
import type { PlanTier } from "./types";

/**
 * Server-side EmailJS REST API helper (zero extra dependencies).
 * Configure these env vars in .env.local / Netlify / Vercel:
 *   EMAILJS_SERVICE_ID=service_mf2lnj7
 *   EMAILJS_PUBLIC_KEY=<your_emailjs_public_key>
 *   EMAILJS_PRIVATE_KEY=<your_emailjs_private_key>
 *   EMAILJS_ADMIN_TEMPLATE_ID=<template_id_for_new_registration>
 *   EMAILJS_APPROVAL_TEMPLATE_ID=<template_id_for_client_approval>
 *   ADMIN_NOTIFICATION_EMAIL=care.dawaup@gmail.com
 */

const EMAILJS_ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

export interface EmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

function getEmailJsBaseConfig() {
  const serviceId = (process.env.EMAILJS_SERVICE_ID || "").trim();
  const publicKey = (process.env.EMAILJS_PUBLIC_KEY || "").trim();
  const privateKey = (process.env.EMAILJS_PRIVATE_KEY || "").trim();
  const adminEmail = (
    process.env.ADMIN_NOTIFICATION_EMAIL || "care.dawaup@gmail.com"
  ).trim();

  return { serviceId, publicKey, privateKey, adminEmail };
}

async function sendViaEmailJs(
  templateId: string,
  templateParams: Record<string, string>
): Promise<EmailResult> {
  const { serviceId, publicKey, privateKey } = getEmailJsBaseConfig();

  if (!serviceId || !publicKey || !templateId) {
    const missing = [
      !serviceId && "EMAILJS_SERVICE_ID",
      !publicKey && "EMAILJS_PUBLIC_KEY",
      !templateId && "EMAILJS_ADMIN_TEMPLATE_ID/EMAILJS_APPROVAL_TEMPLATE_ID",
    ].filter(Boolean);
    console.error("EmailJS skipped — missing env vars:", missing.join(", "));
    return {
      sent: false,
      skipped: true,
      error: `EmailJS environment variables are missing: ${missing.join(", ")}`,
    };
  }

  try {
    const payload: Record<string, unknown> = {
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: templateParams,
    };
    if (privateKey) {
      payload.accessToken = privateKey;
    }

    const res = await fetch(EMAILJS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("EmailJS send failed:", res.status, text);
      return {
        sent: false,
        error: text || `EmailJS HTTP ${res.status}`,
      };
    }

    console.log("EmailJS sent successfully:", { serviceId, templateId });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    console.error("EmailJS request error:", msg);
    return { sent: false, error: msg };
  }
}

/**
 * 1) Sent to Admin (care.dawaup@gmail.com) whenever a new pharmacy registers on the home page.
 */
export async function sendAdminNewRegistrationEmail(params: {
  storeName: string;
  ownerName: string;
  phone: string;
  clientEmail: string;
  city: string;
  form20: string;
  form21: string;
  pharmacistName: string;
  uppcRegNo: string;
  planTier: PlanTier;
  address: string;
  adminLeadsUrl: string;
  importedMedicines: number;
}): Promise<EmailResult> {
  const templateId = (process.env.EMAILJS_ADMIN_TEMPLATE_ID || "").trim();
  const { adminEmail } = getEmailJsBaseConfig();
  const planLabel = PLAN_META[params.planTier]?.label || params.planTier;

  return sendViaEmailJs(templateId, {
    to_email: adminEmail,
    to_name: "DawaUP Admin",
    brand_name: "DawaUP",
    store_name: params.storeName,
    owner_name: params.ownerName,
    phone: params.phone,
    client_email: params.clientEmail || "Not provided",
    city: params.city,
    form_20: params.form20,
    form_21: params.form21,
    pharmacist_name: params.pharmacistName,
    uppc_reg_no: params.uppcRegNo,
    plan_name: planLabel,
    address: params.address,
    imported_medicines: String(params.importedMedicines),
    admin_leads_url: params.adminLeadsUrl,
    subject: `New Pharmacy Registration: ${params.storeName} (${planLabel})`,
  });
}

/**
 * 2) Sent to the Client (pharmacy owner) when Admin clicks "Approve & Go Live".
 */
export async function sendClientApprovalEmail(params: {
  toEmail: string;
  ownerName: string;
  storeName: string;
  liveUrl: string;
  portalUrl: string;
  planTier: PlanTier;
  form20: string;
  form21: string;
}): Promise<EmailResult> {
  const cleanEmail = (params.toEmail || "").trim();
  if (!cleanEmail) {
    return {
      sent: false,
      skipped: true,
      error: "No client email saved for this pharmacy.",
    };
  }

  const templateId = (process.env.EMAILJS_APPROVAL_TEMPLATE_ID || "").trim();
  const planLabel = PLAN_META[params.planTier]?.label || params.planTier;
  const includesPortal =
    params.planTier === "autosync" || params.planTier === "enterprise";

  return sendViaEmailJs(templateId, {
    to_email: cleanEmail,
    to_name: params.ownerName || params.storeName,
    brand_name: "DawaUP",
    store_name: params.storeName,
    owner_name: params.ownerName,
    plan_name: planLabel,
    form_20: params.form20,
    form_21: params.form21,
    live_url: params.liveUrl,
    portal_section: includesPortal
      ? `Owner Login Portal (6-digit PIN): ${params.portalUrl}`
      : "Contact support on WhatsApp (+91 94271 80139) for weekly stock updates or plan upgrades.",
    portal_url: includesPortal ? params.portalUrl : "",
    support_email: "care.dawaup@gmail.com",
    support_phone: "+91 94271 80139",
    subject: `Your Pharmacy Website is LIVE — ${params.storeName} | DawaUP`,
  });
}
