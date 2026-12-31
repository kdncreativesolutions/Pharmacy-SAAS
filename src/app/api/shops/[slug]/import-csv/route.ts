import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getPortalSession, isAdminAuthenticated } from "@/lib/auth";
import { parseStockCsv } from "@/lib/csv";
import { getShopBySlug, replaceMedicinesBulk } from "@/lib/db";
import { getPlanFeatures } from "@/lib/defaults";
import { parseStockSpreadsheetBuffer } from "@/lib/excel";

function parseImportMode(raw: unknown): "replace" | "append" | "merge" {
  const val = String(raw || "merge").toLowerCase();
  if (val === "replace") return "replace";
  if (val === "append") return "append";
  return "merge";
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const isAdmin = await isAdminAuthenticated();
  const portal = await getPortalSession(slug);

  if (!isAdmin && !portal) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const shop = await getShopBySlug(slug, { includeUnpublished: isAdmin });
    if (!shop) {
      return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
    }

    // Package-wise gate: Owner Portal self-service Excel upload requires Auto-Sync or Hospital Enterprise
    if (!isAdmin && !getPlanFeatures(shop.plan_tier).excelUpload) {
      return NextResponse.json(
        {
          error:
            "Excel / CSV upload is included in Retail Auto-Sync (₹5,999/yr) & Hospital Enterprise plans. Please contact support to upgrade.",
        },
        { status: 403 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    let mode: "replace" | "append" | "merge" = "merge";
    let parsedResult: {
      rows: ReturnType<typeof parseStockCsv>["rows"];
      detectedFormat: string;
      skipped: number;
    };

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const file = fd.get("file");
      mode = parseImportMode(fd.get("mode"));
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
      mode = parseImportMode(body?.mode);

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

    const actor = isAdmin ? "Master Admin" : `Shop Owner Portal (${shop.slug})`;
    const result = await replaceMedicinesBulk(shop.id, parsedResult.rows, {
      mode,
      detectedFormat: parsedResult.detectedFormat,
      performed_by: actor,
    });

    revalidatePath(`/admin/shops/${slug}`);
    revalidatePath(`/${slug}`);
    revalidatePath(`/portal/${slug}`);

    return NextResponse.json({
      ok: true,
      mode,
      imported: result.imported,
      updated: result.updated,
      added: result.added,
      skipped: parsedResult.skipped,
      detectedFormat: parsedResult.detectedFormat,
      stock_last_updated: result.stock_last_updated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Spreadsheet import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
