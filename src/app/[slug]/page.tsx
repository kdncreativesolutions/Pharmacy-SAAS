import type { Metadata } from "next";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PharmacyPausedView } from "@/components/PharmacyPausedView";
import { ShopPortalView } from "@/components/ShopPortalView";
import { getShopBySlug, listMedicines } from "@/lib/db";
import { getShopDisplayStatus, getShopPublicUrl } from "@/lib/defaults";

export const dynamic = "force-dynamic";

// Deduplicates DB lookup between generateMetadata and page render (1 query instead of 2)
const getCachedShop = cache(async (slug: string) => {
  return getShopBySlug(slug, { includeUnpublished: true });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getCachedShop(slug);
  if (!shop) {
    return { title: "Pharmacy Not Found — MedVerify UP" };
  }
  const status = getShopDisplayStatus(shop);
  if (status === "paused") {
    return { title: `${shop.name} — Website Temporarily Paused` };
  }
  if (status === "pending") {
    return { title: `${shop.name} — Pending Admin Approval` };
  }
  return {
    title: `${shop.name} — UP FSDA Public Disclosure Portal`,
    description: `Drug Licence ${shop.form_20} / ${shop.form_21}, Pharmacist ${shop.pharmacist_name} (${shop.uppc_reg_no}), and live weekly medicine stock.`,
  };
}

export default async function DynamicShopPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shop = await getCachedShop(slug);
  if (!shop) {
    notFound();
  }

  const status = getShopDisplayStatus(shop);
  if (status === "paused") {
    return <PharmacyPausedView shop={shop} mode="paused" />;
  }
  if (status === "pending") {
    return <PharmacyPausedView shop={shop} mode="pending" />;
  }

  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").trim();
  const proto =
    h.get("x-forwarded-proto") ||
    (host.includes("localhost") || host.includes("127.0.0.1") ? "http" : "https");
  const origin = host ? `${proto}://${host}` : undefined;

  const medicines = await listMedicines(shop.id, { limit: 2000 });
  const liveUrl = getShopPublicUrl(shop.slug, shop.custom_domain, origin);

  return (
    <ShopPortalView
      shop={shop}
      initialMedicines={medicines}
      liveUrl={liveUrl}
      displayUrl={liveUrl.replace(/^https?:\/\//, "")}
    />
  );
}
