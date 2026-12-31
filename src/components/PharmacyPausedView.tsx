import { AlertCircle, MessageCircle, PauseCircle, Phone, ShieldCheck } from "lucide-react";
import { AGENCY_WHATSAPP_DISPLAY, buildAgencyWhatsAppUrl } from "@/lib/defaults";
import type { PublicShop } from "@/lib/types";

interface PharmacyPausedViewProps {
  shop: PublicShop;
  mode?: "paused" | "pending";
}

export function PharmacyPausedView({
  shop,
  mode = "paused",
}: PharmacyPausedViewProps) {
  const isPending = mode === "pending";
  const renewUrl = buildAgencyWhatsAppUrl(
    isPending
      ? `Namaste! I submitted my pharmacy registration for *${shop.name}*. Please review and approve my website.`
      : `Namaste! I want to renew/reactivate the website for *${shop.name}* (/${shop.slug}).`
  );

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden text-center">
        {/* Top Banner */}
        <div className="bg-gradient-to-br from-[#0A2240] to-slate-800 px-6 py-8 text-white">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center mx-auto mb-4">
            <PauseCircle className="w-9 h-9" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-semibold text-amber-200 mb-3">
            <AlertCircle className="w-3.5 h-3.5" />
            {isPending ? "Pending Admin Approval" : "Subscription Renewal Required"}
          </div>
          <h1 className="text-2xl font-extrabold leading-tight">{shop.name}</h1>
          <p className="text-xs text-slate-300 mt-1.5">{shop.city}</p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-900">
              {isPending
                ? "This pharmacy website is awaiting verification & approval."
                : "This pharmacy website is temporarily paused."}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isPending
                ? "Your details have been received. Once our team approves your store details, this website and Counter QR code will go live automatically."
                : "This site is currently offline pending subscription renewal. If you are the store owner, please renew your annual plan or contact support to restore your website immediately."}
            </p>
            <p className="text-xs text-emerald-800 font-semibold bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 mt-3 leading-relaxed">
              {isPending
                ? "आपकी फार्मेसी का विवरण प्राप्त हो गया है। एडमिन अप्रूवल के बाद यह वेबसाइट लाइव हो जाएगी।"
                : "यह मेडिकल स्टोर वेबसाइट अस्थायी रूप से बंद है। वेबसाइट दोबारा चालू करने के लिए कृपया सदस्यता का नवीनीकरण करें या सपोर्ट से संपर्क करें।"}
            </p>
          </div>

          {/* Store Phone (Patients can still call the pharmacy directly) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-left">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Pharmacy Contact Number
              </div>
              <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                {shop.phone}
              </div>
            </div>
            <a
              href={`tel:${shop.phone}`}
              className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <Phone className="w-3.5 h-3.5" />
              Call Store
            </a>
          </div>

          {/* Renew / Support Actions */}
          <div className="space-y-2.5 pt-1">
            <a
              href={renewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-5 h-5 fill-current" />
              Renew / Contact Support on WhatsApp
            </a>
            <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Support: {AGENCY_WHATSAPP_DISPLAY} • All store data is safely preserved</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
