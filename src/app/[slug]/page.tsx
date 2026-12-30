import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PharmacyPausedView } from "@/components/PharmacyPausedView";
import { ShopPortalView } from "@/components/ShopPortalView";
import { getShopBySlug, listMedicines } from "@/lib/db";
import { getShopPublicUrl } from "@/lib/defaults";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShopBySlug(slug, { includeUnpublished: true });
  if (!shop) {
    return { title: "Pharmacy Not Found — MedVerify UP" };
  }
  if (!shop.is_published || shop.subscription_status === "suspended") {
    return { title: `${shop.name} — Website Temporarily Paused` };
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
  const shop = await getShopBySlug(slug, { includeUnpublished: true });
  if (!shop) {
    notFound();
  }

  // If paused or suspended, show dedicated Renewal / Contact Support page
  if (!shop.is_published || shop.subscription_status === "suspended") {
    return <PharmacyPausedView shop={shop} />;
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
