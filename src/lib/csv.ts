import type { MedicineStatus, StockAuditLog } from "./types";

export interface ParsedMedicineRow {
  brand: string;
  generic_salt: string;
  manufacturer: string;
  ptr: number;
  ptc: number;
  mrp: number;
  status: MedicineStatus;
}

/**
 * Parses a single RFC-4180 CSV line while handling quoted values and commas.
 */
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parsePrice(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val.replace(/[₹,\s]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

function inferStatus(rawStatus: string | undefined, rawQty: string | undefined): MedicineStatus {
  if (rawStatus !== undefined && rawStatus.trim() !== "") {
    const s = rawStatus.toLowerCase().trim();
    if (s === "out of stock" || s === "out" || s === "oos" || s === "no" || s === "absent" || s === "0" || s.includes("out of stock")) {
      return "Out of Stock";
    }
    if (s === "low stock" || s === "low" || s === "less" || s === "limited" || s.includes("low stock")) {
      return "Low Stock";
    }
    if (s === "available" || s === "in stock" || s === "instock" || s === "yes" || s === "ok" || s === "avail") {
      return "Available";
    }
    // Unrecognized / invalid status text in Excel -> show "-"
    return "-";
  }

  if (rawQty !== undefined && rawQty.trim() !== "") {
    const qty = parseFloat(rawQty.replace(/[^0-9.-]/g, ""));
    if (Number.isFinite(qty)) {
      if (qty <= 0) return "Out of Stock";
      if (qty <= 5) return "Low Stock";
      return "Available";
    }
  }

  // Missing / blank status in Excel -> show "-"
  return "-";
}

/**
 * Smart CSV parser supporting standard format as well as Marg ERP, Vyapar,
 * Tally, and RedBook exported stock sheets. Strips private columns automatically.
 */
export function parseStockCsv(raw: string): {
  rows: ParsedMedicineRow[];
  detectedFormat: string;
  skipped: number;
} {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], detectedFormat: "empty", skipped: 0 };
  }

  const firstCols = parseCsvLine(lines[0]).map(normalizeHeader);
  const looksLikeHeader = firstCols.some((c) =>
    [
      "brand",
      "brandname",
      "item",
      "itemname",
      "product",
      "productname",
      "medicine",
      "medicinename",
      "particulars",
      "name",
      "generic",
      "salt",
      "composition",
      "mrp",
      "ptr",
      "ptc",
      "prate",
    ].includes(c)
  );

  let idxBrand = 0;
  let idxGeneric = 1;
  let idxMfg = 2;
  let idxPtr = 3;
  let idxPtc = 4;
  let idxMrp = 5;
  let idxStatus = 6;
  let idxQty = -1;
  let startRow = 0;
  let detectedFormat = "Standard CSV";

  if (looksLikeHeader) {
    startRow = 1;
    const findIdx = (keys: string[]) =>
      firstCols.findIndex((c) => keys.some((k) => c === k || c.includes(k)));

    idxBrand = findIdx(["brandname", "brand", "itemname", "productname", "medicinename", "particulars", "product", "item", "name"]);
    idxGeneric = findIdx(["genericsalt", "genericname", "generic", "salt", "composition", "molecule"]);
    idxMfg = findIdx(["manufacturer", "mfg", "company", "brandowner", "make"]);
    idxPtr = findIdx(["ptr", "prate", "purchaserate", "purchaseprice", "cost", "landing"]);
    idxPtc = findIdx(["ptc", "salerate", "srate", "patientrate", "sellingprice", "price"]);
    idxMrp = findIdx(["mrp", "maxretailprice"]);
    idxStatus = findIdx(["status", "availability", "stockstatus"]);
    idxQty = findIdx(["closingqty", "closingstock", "qty", "quantity", "stock", "balance", "clqty"]);

    if (firstCols.some((c) => c.includes("prate") || c.includes("clqty"))) {
      detectedFormat = "Marg ERP Export";
    } else if (firstCols.some((c) => c.includes("particulars"))) {
      detectedFormat = "Tally Export";
    } else if (firstCols.some((c) => c.includes("itemname") && c.includes("saleprice"))) {
      detectedFormat = "Vyapar Export";
    } else {
      detectedFormat = "Header-Mapped CSV";
    }
  }

  const rows: ParsedMedicineRow[] = [];
  let skipped = 0;

  for (let i = startRow; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const brand = idxBrand >= 0 ? (cols[idxBrand] || "").trim() : "";
    if (!brand) {
      skipped++;
      continue;
    }

    const mrp = idxMrp >= 0 ? parsePrice(cols[idxMrp]) : 0;
    const ptr = idxPtr >= 0 ? parsePrice(cols[idxPtr]) : 0;
    const ptc = idxPtc >= 0 ? parsePrice(cols[idxPtc]) : mrp;

    const rawStatus = idxStatus >= 0 ? cols[idxStatus] : undefined;
    const rawQty = idxQty >= 0 ? cols[idxQty] : undefined;

    rows.push({
      brand: brand.slice(0, 140),
      generic_salt:
        idxGeneric >= 0 && cols[idxGeneric]
          ? cols[idxGeneric].trim().slice(0, 200)
          : "-",
      manufacturer:
        idxMfg >= 0 && cols[idxMfg] ? cols[idxMfg].trim().slice(0, 120) : "-",
      ptr,
      ptc: ptc > 0 ? ptc : mrp,
      mrp,
      status: inferStatus(rawStatus, rawQty),
    });
  }

  return { rows, detectedFormat, skipped };
}

export function buildAuditLogsCsv(logs: StockAuditLog[], shopName: string): string {
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return s.includes(",") || s.includes('"') || s.includes("\n")
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const header = "Timestamp,Shop,Action,Item Count,Performed By,Summary";
  const body = logs.map((l) =>
    [
      escape(new Date(l.created_at).toISOString()),
      escape(shopName),
      escape(l.action),
      escape(l.item_count),
      escape(l.performed_by),
      escape(l.summary),
    ].join(",")
  );
  return [header, ...body].join("\n");
}

export const SAMPLE_CSV_CONTENT = [
  "Brand,Generic,Manufacturer,PTR,PTC,MRP,Status",
  "Dolo 650 Tablet,Paracetamol 650mg,Micro Labs,22.40,30.00,33.76,Available",
  "Pan-D Capsule,Pantoprazole 40mg + Domperidone 30mg,Alkem Laboratories,138.00,185.00,199.00,Available",
  "Augmentin 625 Duo,Amoxicillin 500mg + Clavulanic Acid 125mg,GSK Pharma,158.50,205.00,223.17,Available",
  "Azithral 500 Tablet,Azithromycin 500mg,Alembic Pharma,84.20,112.00,119.50,Low Stock",
  "Monocef 1gm Injection,Ceftriaxone 1000mg,Aristo Pharma,42.50,64.00,68.75,Available",
  "Allegra 120 Tablet,Fexofenadine 120mg,Sanofi India,152.00,202.00,216.80,Out of Stock",
].join("\n");
