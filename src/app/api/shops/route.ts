import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { createShop, listShops } from "@/lib/db";

const createShopSchema = z.object({
  slug: z.string().max(50).optional(),
  custom_domain: z.string().max(120).nullable().optional(),
  name: z.string().min(2).max(160),
  city: z.string().max(80).optional(),
  district: z.string().max(80).optional(),
  shop_type: z.enum(["retail", "hospital"]).default("retail"),
  template: z
    .enum(["emerald", "navy", "teal", "saffron", "indigo", "minimal"])
    .default("emerald"),
  plan_tier: z.enum(["budget", "starter", "autosync", "enterprise"]).default("autosync"),
  form_20: z.string().min(2).max(80),
  form_21: z.string().min(2).max(80),
  owner_name: z.string().min(2).max(120),
  address: z.string().min(4).max(300),
  phone: z.string().min(6).max(30),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  timings: z.string().max(100).optional(),
  pharmacist_name: z.string().min(2).max(120),
  pharmacist_qual: z.string().max(80).optional(),
  uppc_reg_no: z.string().min(2).max(60),
  portal_pin: z
    .string()
    .regex(/^\d{6}$/, "Owner PIN must be exactly 6 digits")
    .optional(),
  renewal_date: z.string().optional(),
  subscription_status: z.enum(["active", "grace", "suspended"]).optional(),
  seed_medicines: z.boolean().optional(),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const shops = await listShops();
  return NextResponse.json({ shops });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const json = await req.json();
    const parsed = createShopSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid shop data", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const shop = await createShop({
      ...parsed.data,
      performed_by: "Master Admin",
    });
    revalidatePath("/admin");
    revalidatePath("/admin/shops");
    revalidatePath(`/${shop.slug}`);
    return NextResponse.json({ shop }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create shop";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
