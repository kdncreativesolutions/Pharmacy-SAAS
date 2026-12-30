import * as XLSX from "xlsx";
import { parseStockCsv, type ParsedMedicineRow } from "./csv";

/**
 * Parses an uploaded Excel (.xlsx / .xls) or CSV file buffer into normalized medicine rows.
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
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { rows: [], detectedFormat: "Empty Excel File", skipped: 0 };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const csvText = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
  const result = parseStockCsv(csvText);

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
    ["Column", "Required?", "Example / Allowed Values"],
    ["Brand", "Yes", "Dolo 650 Tablet"],
    ["Generic Salt", "Recommended", "Paracetamol 650mg"],
    ["Manufacturer", "Recommended", "Micro Labs"],
    ["PTR", "Hospital Only", "22.40 (Purchase rate)"],
    ["PTC", "Hospital Only", "30.00 (Patient billing rate)"],
    ["MRP", "Optional", "33.76"],
    ["Status", "Recommended", "Available | Low Stock | Out of Stock"],
    ["", "", ""],
    ["Tip", "Marg / Vyapar / Tally", "You can also upload your direct ERP Excel/CSV export — columns are auto-detected."],
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guide);
  wsGuide["!cols"] = [{ wch: 18 }, { wch: 22 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, "Instructions");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export const BLANK_CSV_TEMPLATE =
  "Brand,Generic Salt,Manufacturer,PTR,PTC,MRP,Status\n";
