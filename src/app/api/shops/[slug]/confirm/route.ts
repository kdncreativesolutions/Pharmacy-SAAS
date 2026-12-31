import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPortalSession, isAdminAuthenticated } from "@/lib/auth";
import { confirmWeeklyStock, getShopBySlug } from "@/lib/db";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const isAdmin = await isAdminAuthenticated();
  const portal = await getPortalSession(slug);

  if (!isAdmin && !portal) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shop = await getShopBySlug(slug, { includeUnpublished: isAdmin });
  if (!shop) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }

  const actor = isAdmin ? "Master Admin" : `Shop Owner Portal (${shop.slug})`;
  const result = await confirmWeeklyStock(shop.id, actor);
  revalidatePath(`/admin/shops/${slug}`);
  revalidatePath(`/${slug}`);
  return NextResponse.json({ ok: true, ...result });
}
