import { notFound } from "next/navigation";
import { PortalClient } from "@/components/PortalClient";
import { getPortalSession, isAdminAuthenticated } from "@/lib/auth";
import { getShopBySlug, listMedicines } from "@/lib/db";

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

  const isAdmin = await isAdminAuthenticated();
  const portal = await getPortalSession(shop.slug);
  const authenticated = Boolean(isAdmin || portal);

  const medicines = authenticated ? await listMedicines(shop.id, { limit: 1000 }) : [];

  return (
    <PortalClient
      slug={shop.slug}
      shopName={shop.name}
      initialAuthenticated={authenticated}
      initialLastUpdated={shop.stock_last_updated}
      initialMedicines={medicines}
    />
  );
}
