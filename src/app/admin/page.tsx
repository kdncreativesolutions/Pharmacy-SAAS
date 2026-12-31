import { redirect } from "next/navigation";
import { AdminOverviewClient } from "@/components/AdminOverviewClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { countPendingOnboardingRequests, listShops } from "@/lib/db";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const [shops, pendingLeadsCount] = await Promise.all([
    listShops(),
    countPendingOnboardingRequests(),
  ]);

  return (
    <AdminOverviewClient
      initialShops={shops}
      pendingLeadsCount={pendingLeadsCount}
      backend={getDataBackendName()}
    />
  );
}
