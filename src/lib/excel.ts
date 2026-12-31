import * as XLSX from "xlsx";
import { parseStockCsv, parseStockMatrix, type ParsedMedicineRow } from "./csv";

/**
 * Parses an uploaded Excel (.xlsx / .xls) or CSV file buffer into normalized medicine rows.
 * Uses sheet_to_json(header: 1) so formulas, numeric rates, commas, and Unicode values stay intact,
 * and skips Marg/Tally/Vyapar banner rows automatically.
 */
export function parseStockSpreadsheetBuffer(
  buffer: ArrayBuffer | Buffer,
  fileName: string
): {
  rows: ParsedMedicineRow[];
  detectedFormat: string;
  skipped: number;
} {
  const lower = (fileName || "").toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    const text = Buffer.from(buffer as ArrayBuffer).toString("utf8");
    return parseStockCsv(text);
  }

  // Excel (.xlsx / .xls) via SheetJS
  const workbook = XLSX.read(buffer, { type: "buffer", raw: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { rows: [], detectedFormat: "Empty Excel File", skipped: 0 };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: "",
  });

  const result = parseStockMatrix(matrix);

  const excelFormat =
    result.detectedFormat === "Standard CSV"
      ? "Excel Workbook"
      : `${result.detectedFormat} (Excel)`;

  return {
    rows: result.rows,
    detectedFormat: excelFormat,
    skipped: result.skipped,
  };
}

/**
 * Generates a BLANK Excel (.xlsx) stock upload template so pharmacy owners
 * can enter their own medicines and upload cleanly without sample clutter.
 */
export function buildBlankTemplateWorkbook(): Buffer {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Blank entry sheet with exact column headers only
  const headers = [
    ["Brand", "Generic Salt", "Manufacturer", "PTR", "PTC", "MRP", "Status"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(headers);
  ws["!cols"] = [
    { wch: 26 },
    { wch: 32 },
    { wch: 22 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 15 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Medicine Stock");

  // Sheet 2: Short Instructions
  const guide = [
    ["Column", "Auto-Detected Aliases", "Notes"],
    ["Brand", "Item Name / Medicine / Particulars / Brand", "Required"],
    ["Generic Salt", "Salt / Composition / Generic", "Recommended"],
    ["Manufacturer", "Company / Mfg / Make", "Shown on Hospital Enterprise"],
    ["PTR", "P.Rate / Purchase Rate / Landing Cost", "Hospital Enterprise Only"],
    ["PTC", "S.Rate / Billing Rate / Sale Price / MRP", "Hospital Enterprise Only"],
    ["MRP", "MRP / Max Retail Price", "Optional"],
    ["Status / Qty", "Status OR Closing Qty (> 0 = Available, 0 = Out of Stock)", "Blank/invalid shows '-'"],
    ["Privacy Filter", "Supplier, Batch, Expiry, GST, Profit %, Patient Info", "Automatically ignored!"],
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guide);
  wsGuide["!cols"] = [{ wch: 18 }, { wch: 48 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, "Instructions");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export const BLANK_CSV_TEMPLATE =
  "Brand,Generic Salt,Manufacturer,PTR,PTC,MRP,Status\n";
