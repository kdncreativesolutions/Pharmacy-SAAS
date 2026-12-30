import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseStockCsv } from "@/lib/csv";
import { getShopBySlug, replaceMedicinesBulk } from "@/lib/db";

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

    const body = await req.json();
    const csvText = String(body?.csv || "");
    const mode = body?.mode === "append" ? "append" : "replace";

    if (!csvText.trim()) {
      return NextResponse.json({ error: "CSV content is empty" }, { status: 400 });
    }

    const { rows, detectedFormat, skipped } = parseStockCsv(csvText);
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No valid medicine rows found in CSV." },
        { status: 400 }
      );
    }

    const result = await replaceMedicinesBulk(shop.id, rows, {
      mode,
      detectedFormat,
      performed_by: "Master Admin",
    });

    return NextResponse.json({
      ok: true,
      imported: result.imported,
      skipped,
      detectedFormat,
      stock_last_updated: result.stock_last_updated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "CSV import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
