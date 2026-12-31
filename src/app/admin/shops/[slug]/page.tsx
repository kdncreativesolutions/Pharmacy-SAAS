import { notFound, redirect } from "next/navigation";
import { AdminShopDetailClient } from "@/components/AdminShopDetailClient";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  countPendingOnboardingRequests,
  getShopBySlug,
  listMedicines,
} from "@/lib/db";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminShopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const { slug } = await params;
  const shop = await getShopBySlug(slug, { includeUnpublished: true });
  if (!shop) {
    notFound();
  }

  const [medicines, pendingLeadsCount] = await Promise.all([
    listMedicines(shop.id, { limit: 2000 }),
    countPendingOnboardingRequests(),
  ]);

  return (
    <AdminShopDetailClient
      initialShop={shop}
      initialMedicines={medicines}
      initialAuditLogs={[]}
      pendingLeadsCount={pendingLeadsCount}
      backend={getDataBackendName()}
      appBaseUrl={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
      rootDomain={process.env.NEXT_PUBLIC_ROOT_DOMAIN || "medverify.in"}
    />
  );
}
