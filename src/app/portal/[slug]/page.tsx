import { headers } from "next/headers";
import { ArrowLeft, Lock, MessageCircle } from "lucide-react";
import { PortalClient } from "@/components/PortalClient";
import { getPortalSession } from "@/lib/auth";
import { getShopBySlug, listMedicines } from "@/lib/db";
import {
  buildAgencyWhatsAppUrl,
  getPlanFeatures,
  getShopPublicUrl,
} from "@/lib/defaults";

import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function ShopOwnerPortalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shop = await getShopBySlug(slug, { includeUnpublished: true });
  if (!shop) {
    notFound();
  }

  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").trim();
  const proto =
    h.get("x-forwarded-proto") ||
    (host.includes("localhost") || host.includes("127.0.0.1") ? "http" : "https");
  const origin = host ? `${proto}://${host}` : undefined;
  const publicStoreUrl = getShopPublicUrl(shop.slug, shop.custom_domain, origin);

  const features = getPlanFeatures(shop.plan_tier);

  // Strictly block Owner Portal login on Retail Starter (starter / budget) plans
  if (!features.excelUpload) {
    const upgradeUrl = buildAgencyWhatsAppUrl(
      `Namaste! I want to upgrade *${shop.name}* (/${shop.slug}) from Retail Starter to Retail Auto-Sync (₹5,999/yr) to unlock Owner Login Portal & Excel Stock Upload.`
    );
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden text-center">
          <div className="bg-gradient-to-br from-[#0A2240] to-amber-700 px-6 py-8 text-white">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-7 h-7 text-amber-200" />
            </div>
            <div className="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-[11px] font-bold text-amber-100 mb-2">
              {features.tierName} Plan
            </div>
            <h1 className="text-xl font-extrabold">{shop.name}</h1>
          </div>

          <div className="p-6 sm:p-8 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">
              Owner Login Portal Not Included in Retail Starter
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Self-service Pharmacy Owner Login and Excel / CSV stock upload
              (Marg, Vyapar, Tally) are available only on{" "}
              <strong>Retail Auto-Sync (₹5,999/yr)</strong> and{" "}
              <strong>Hospital Enterprise (₹14,999/yr)</strong> plans.
            </p>
            <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 leading-relaxed">
              यह सुविधा केवल Retail Auto-Sync और Hospital Enterprise प्लान में उपलब्ध है।
              अपग्रेड करने के लिए एडमिन से संपर्क करें।
            </p>

            <a
              href={upgradeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              Upgrade Plan on WhatsApp
            </a>

            <div className="pt-1">
              <a
                href={publicStoreUrl}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to public store page
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Strictly require this pharmacy's own PIN session (never auto-login from /admin)
  const portal = await getPortalSession(shop.slug);
  const authenticated = Boolean(portal);

  const medicines = authenticated ? await listMedicines(shop.id, { limit: 1000 }) : [];

  return (
    <PortalClient
      slug={shop.slug}
      shopName={shop.name}
      planTier={shop.plan_tier}
      initialAuthenticated={authenticated}
      initialLastUpdated={shop.stock_last_updated}
      initialMedicines={medicines}
    />
  );
}
