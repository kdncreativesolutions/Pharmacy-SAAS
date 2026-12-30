import { NextRequest, NextResponse } from "next/server";
import { BLANK_CSV_TEMPLATE, buildBlankTemplateWorkbook } from "@/lib/excel";

export async function GET(req: NextRequest) {
  const format = (req.nextUrl.searchParams.get("format") || "xlsx").toLowerCase();

  if (format === "csv") {
    return new NextResponse(BLANK_CSV_TEMPLATE, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="medicine-stock-blank-template.csv"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const buffer = buildBlankTemplateWorkbook();
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="medicine-stock-blank-template.xlsx"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
