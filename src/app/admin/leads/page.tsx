import { redirect } from "next/navigation";
import { AdminLeadsClient } from "@/components/AdminLeadsClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { listOnboardingRequests } from "@/lib/db";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const requests = await listOnboardingRequests();
  return (
    <AdminLeadsClient
      initialRequests={requests}
      backend={getDataBackendName()}
    />
  );
}
