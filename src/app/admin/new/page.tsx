import { redirect } from "next/navigation";
import { NewShopForm } from "@/components/NewShopForm";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminNewShopPage() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    redirect("/admin/login");
  }
  return <NewShopForm />;
}
