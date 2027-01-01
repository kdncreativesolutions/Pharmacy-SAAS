import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteOnboardingRequest,
  getShopById,
  updateOnboardingStatus,
} from "@/lib/db";
import { getShopPublicUrl } from "@/lib/defaults";
import { sendClientApprovalEmail } from "@/lib/emailjs";

const patchSchema = z.object({
  status: z.enum(["pending", "approved", "archived"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const json = await req.json();
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await updateOnboardingStatus(id, parsed.data.status);
  if (!updated) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  let emailSent = false;
  let emailSkipped = false;
  let emailError: string | undefined;

  // Send client confirmation email with live website link when Admin approves
  if (parsed.data.status === "approved" && updated.generated_shop_id) {
    const shop = await getShopById(updated.generated_shop_id);
    if (shop) {
      const proto =
        req.headers.get("x-forwarded-proto") ||
        req.nextUrl.protocol.replace(":", "") ||
        "https";
      const host =
        req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
      const origin = host ? `${proto}://${host}` : undefined;
      const liveUrl = getShopPublicUrl(shop.slug, shop.custom_domain, origin);
      const portalBase = (
        origin ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "https://dawaup.in"
      ).replace(/\/$/, "");
      const portalUrl = `${portalBase}/portal/${shop.slug}`;
      const toEmail = (updated.email || shop.email || "").trim();

      const emailRes = await sendClientApprovalEmail({
        toEmail,
        ownerName: shop.owner_name || updated.owner_name,
        storeName: shop.name || updated.store_name,
        liveUrl,
        portalUrl,
        planTier: shop.plan_tier,
        form20: shop.form_20,
        form21: shop.form_21,
      });
      emailSent = emailRes.sent;
      emailSkipped = Boolean(emailRes.skipped);
      emailError = emailRes.error;
    }
  }

  revalidatePath("/admin");
  revalidatePath("/admin/shops");
  revalidatePath("/admin/leads");
  revalidatePath("/", "layout");
  return NextResponse.json({
    request: updated,
    emailSent,
    emailSkipped,
    emailError,
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const deleted = await deleteOnboardingRequest(id);
  if (!deleted) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  return NextResponse.json({ ok: true });
}
