import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteShop, getShopBySlug, listMedicines, updateShop } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  custom_domain: z.string().max(120).nullable().optional(),
  city: z.string().max(80).optional(),
  district: z.string().max(80).optional(),
  shop_type: z.enum(["retail", "hospital"]).optional(),
  template: z
    .enum(["emerald", "navy", "teal", "saffron", "indigo", "minimal"])
    .optional(),
  plan_tier: z.enum(["budget", "starter", "autosync", "enterprise"]).optional(),
  form_20: z.string().min(2).max(80).optional(),
  form_21: z.string().min(2).max(80).optional(),
  owner_name: z.string().min(2).max(120).optional(),
  address: z.string().min(4).max(300).optional(),
  phone: z.string().min(6).max(30).optional(),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  timings: z.string().max(100).optional(),
  pharmacist_name: z.string().min(2).max(120).optional(),
  pharmacist_qual: z.string().max(80).optional(),
  uppc_reg_no: z.string().min(2).max(60).optional(),
  pharmacist_photo_url: z.string().max(1000).optional(),
  pharmacist_consent: z.boolean().optional(),
  portal_pin: z
    .string()
    .regex(/^\d{6}$/, "Owner PIN must be exactly 6 digits")
    .optional(),
  subscription_status: z.enum(["active", "grace", "suspended"]).optional(),
  renewal_date: z.string().optional(),
  is_published: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const isAdmin = await isAdminAuthenticated();
  const shop = await getShopBySlug(slug, { includeUnpublished: isAdmin });
  if (!shop) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }

  const search = req.nextUrl.searchParams.get("search") || undefined;
  const status = req.nextUrl.searchParams.get("status") || undefined;
  const medicines = await listMedicines(shop.id, { search, status });

  return NextResponse.json({ shop, medicines, totalMedicines: medicines.length });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { slug } = await context.params;
    const json = await req.json();
    const parsed = updateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await updateShop(slug, {
      ...parsed.data,
      performed_by: "Master Admin",
    });
    if (!updated) {
      return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
    }
    revalidatePath("/admin");
    revalidatePath("/admin/shops");
    revalidatePath(`/admin/shops/${slug}`);
    revalidatePath(`/${slug}`);
    revalidatePath("/");
    return NextResponse.json({ shop: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update shop";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { slug } = await context.params;
  const deleted = await deleteShop(slug);
  if (!deleted) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }
  revalidatePath("/admin");
  revalidatePath("/admin/shops");
  revalidatePath(`/admin/shops/${slug}`);
  revalidatePath(`/${slug}`);
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
