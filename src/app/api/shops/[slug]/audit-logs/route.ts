import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { buildAuditLogsCsv } from "@/lib/csv";
import { getShopBySlug, listAuditLogs } from "@/lib/db";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = await context.params;
  const shop = await getShopBySlug(slug, { includeUnpublished: true });
  if (!shop) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }

  const logs = await listAuditLogs(shop.id, 250);
  const format = req.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const csv = buildAuditLogsCsv(logs, shop.name);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${shop.slug}-audit-logs.csv"`,
      },
    });
  }

  return NextResponse.json({ logs });
}
