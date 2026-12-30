import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import { listOnboardingRequests, listShops } from "@/lib/db";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    redirect("/admin/login");
  }

  const [shops, requests] = await Promise.all([
    listShops(),
    listOnboardingRequests(),
  ]);

  return (
    <AdminDashboard
      initialShops={shops}
      initialRequests={requests}
      backend={getDataBackendName()}
      appBaseUrl={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
      rootDomain={process.env.NEXT_PUBLIC_ROOT_DOMAIN || "medverify.in"}
    />
  );
}
