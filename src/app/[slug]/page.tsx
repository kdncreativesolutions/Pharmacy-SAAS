import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopPortalView } from "@/components/ShopPortalView";
import { getShopBySlug, listMedicines } from "@/lib/db";
import { getShopPublicUrl, getSubdomainDisplayUrl } from "@/lib/defaults";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);
  if (!shop) {
    return { title: "Pharmacy Not Found — MedVerify UP" };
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
  const shop = await getShopBySlug(slug);
  if (!shop) {
    notFound();
  }

  const medicines = await listMedicines(shop.id, { limit: 2000 });
  const liveUrl = getShopPublicUrl(shop.slug, shop.custom_domain);
  const subdomainUrl = getSubdomainDisplayUrl(shop.slug);

  return (
    <ShopPortalView
      shop={shop}
      initialMedicines={medicines}
      liveUrl={liveUrl}
      subdomainUrl={subdomainUrl}
      showControlBar
    />
  );
}
