import { redirect } from "next/navigation";
import { NewShopForm } from "@/components/NewShopForm";
import { isAdminAuthenticated } from "@/lib/auth";
import { countPendingOnboardingRequests } from "@/lib/db";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminNewShopPage() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    redirect("/admin/login");
  }
  const pendingLeadsCount = await countPendingOnboardingRequests();
  return (
    <NewShopForm
      backend={getDataBackendName()}
      pendingLeadsCount={pendingLeadsCount}
    />
  );
}
