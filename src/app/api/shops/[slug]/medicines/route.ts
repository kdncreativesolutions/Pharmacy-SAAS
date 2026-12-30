import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { addMedicine, getShopBySlug, listMedicines } from "@/lib/db";

const createMedSchema = z.object({
  brand: z.string().min(1).max(160),
  generic_salt: z.string().max(200).optional(),
  manufacturer: z.string().max(120).optional(),
  ptr: z.coerce.number().min(0).optional(),
  ptc: z.coerce.number().min(0).optional(),
  mrp: z.coerce.number().min(0).optional(),
  status: z
    .enum(["Available", "Low Stock", "Out of Stock", "-"])
    .default("Available"),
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
  return NextResponse.json({ medicines });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { slug } = await context.params;
    const shop = await getShopBySlug(slug, { includeUnpublished: true });
    if (!shop) {
      return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
    }

    const json = await req.json();
    const parsed = createMedSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid medicine details", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const medicine = await addMedicine(shop.id, {
      ...parsed.data,
      performed_by: "Master Admin",
    });
    return NextResponse.json({ medicine }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add medicine";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
