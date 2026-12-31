import { redirect } from "next/navigation";
import { AdminShopsListClient } from "@/components/AdminShopsListClient";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  countPendingOnboardingRequests,
  listShops,
} from "@/lib/db";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminShopsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const [shops, pendingLeadsCount] = await Promise.all([
    listShops(),
    countPendingOnboardingRequests(),
  ]);

  return (
    <AdminShopsListClient
      initialShops={shops}
      pendingLeadsCount={pendingLeadsCount}
      backend={getDataBackendName()}
    />
  );
}
