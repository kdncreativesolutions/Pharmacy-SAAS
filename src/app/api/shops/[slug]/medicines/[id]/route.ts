import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPortalSession, isAdminAuthenticated } from "@/lib/auth";
import { deleteMedicine, getShopBySlug, updateMedicine } from "@/lib/db";

const patchMedSchema = z.object({
  brand: z.string().min(1).max(160).optional(),
  generic_salt: z.string().max(200).optional(),
  manufacturer: z.string().max(120).optional(),
  ptr: z.coerce.number().min(0).optional(),
  ptc: z.coerce.number().min(0).optional(),
  mrp: z.coerce.number().min(0).optional(),
  status: z.enum(["Available", "Low Stock", "Out of Stock", "-"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await context.params;
  const isAdmin = await isAdminAuthenticated();
  const portal = await getPortalSession(slug);

  if (!isAdmin && !portal) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shop = await getShopBySlug(slug, { includeUnpublished: isAdmin });
  if (!shop) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }

  const json = await req.json();
  const parsed = patchMedSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  // Shop owners via PIN portal can only toggle availability status
  const payload = isAdmin ? parsed.data : { status: parsed.data.status };
  const actor = isAdmin ? "Master Admin" : `Shop Owner Portal (${shop.slug})`;

  const medicine = await updateMedicine(shop.id, id, {
    ...payload,
    performed_by: actor,
  });
  if (!medicine) {
    return NextResponse.json({ error: "Medicine not found" }, { status: 404 });
  }
  return NextResponse.json({ medicine });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { slug, id } = await context.params;
  const shop = await getShopBySlug(slug, { includeUnpublished: true });
  if (!shop) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }
  const deleted = await deleteMedicine(shop.id, id, "Master Admin");
  if (!deleted) {
    return NextResponse.json({ error: "Medicine not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
