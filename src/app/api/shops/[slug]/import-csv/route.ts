import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseStockCsv } from "@/lib/csv";
import { getShopBySlug, replaceMedicinesBulk } from "@/lib/db";
import { parseStockSpreadsheetBuffer } from "@/lib/excel";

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

    const contentType = req.headers.get("content-type") || "";
    let mode: "replace" | "append" = "replace";
    let parsedResult: {
      rows: ReturnType<typeof parseStockCsv>["rows"];
      detectedFormat: string;
      skipped: number;
    };

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const file = fd.get("file");
      mode = String(fd.get("mode") || "replace") === "append" ? "append" : "replace";
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please attach an Excel (.xlsx/.xls) or CSV file." }, { status: 400 });
      }
      const lower = file.name.toLowerCase();
      if (
        !lower.endsWith(".xlsx") &&
        !lower.endsWith(".xls") &&
        !lower.endsWith(".csv")
      ) {
        return NextResponse.json(
          { error: "Only .xlsx, .xls, or .csv files are supported." },
          { status: 400 }
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Spreadsheet file must be under 5 MB." },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      parsedResult = parseStockSpreadsheetBuffer(buffer, file.name);
    } else {
      const body = await req.json();
      const csvText = String(body?.csv || "");
      mode = body?.mode === "append" ? "append" : "replace";

      if (!csvText.trim()) {
        return NextResponse.json({ error: "CSV content is empty." }, { status: 400 });
      }
      parsedResult = parseStockCsv(csvText);
    }

    if (parsedResult.rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "No valid medicine rows found. Please check that the first column is Brand / Item Name.",
        },
        { status: 400 }
      );
    }

    const result = await replaceMedicinesBulk(shop.id, parsedResult.rows, {
      mode,
      detectedFormat: parsedResult.detectedFormat,
      performed_by: "Master Admin",
    });

    return NextResponse.json({
      ok: true,
      imported: result.imported,
      skipped: parsedResult.skipped,
      detectedFormat: parsedResult.detectedFormat,
      stock_last_updated: result.stock_last_updated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Spreadsheet import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
