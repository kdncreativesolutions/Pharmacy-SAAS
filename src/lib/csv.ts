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
  return String(h ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function parsePrice(val: unknown): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") {
    return Number.isFinite(val) && val >= 0 ? Math.round(val * 100) / 100 : 0;
  }
  const s = String(val).trim();
  if (!s) return 0;
  // Strip currency symbol, commas, whitespace, and trailing /unit or Dr/Cr tags
  const cleaned = s.replace(/[₹,\s]/g, "").replace(/(dr|cr|pcs|nos|tab|cap|strip|box)$/i, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

function inferStatus(rawStatus: unknown, rawQty: unknown): MedicineStatus {
  const statusStr = String(rawStatus ?? "").trim();
  if (statusStr !== "") {
    const s = statusStr.toLowerCase();
    if (
      s === "out of stock" ||
      s === "out" ||
      s === "oos" ||
      s === "no" ||
      s === "absent" ||
      s === "nil" ||
      s === "0" ||
      s.includes("out of stock") ||
      s.includes("not available")
    ) {
      return "Out of Stock";
    }
    if (
      s === "low stock" ||
      s === "low" ||
      s === "less" ||
      s === "limited" ||
      s.includes("low stock")
    ) {
      return "Low Stock";
    }
    if (
      s === "available" ||
      s === "in stock" ||
      s === "instock" ||
      s === "yes" ||
      s === "ok" ||
      s === "avail"
    ) {
      return "Available";
    }
    // Unrecognized / invalid status text in Excel -> show "-"
    return "-";
  }

  const qtyStr = String(rawQty ?? "").trim();
  if (qtyStr !== "") {
    const cleaned = qtyStr.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    if (cleaned) {
      const qty = parseFloat(cleaned[0]);
      if (Number.isFinite(qty)) {
        // Explicit rule: > 0 => Available, <= 0 => Out of Stock
        return qty > 0 ? "Available" : "Out of Stock";
      }
    }
  }

  // Missing / blank status in Excel -> show "-"
  return "-";
}

// Column alias definitions (exact priority first, then safe partial match)
const BRAND_KEYS = [
  "brandname",
  "brand",
  "itemname",
  "medicinename",
  "medicine",
  "productname",
  "particulars",
  "itemdescription",
  "drugname",
  "product",
  "item",
  "name",
];
const PRIVATE_NAME_EXCLUSIONS = [
  "supplier",
  "vendor",
  "party",
  "patient",
  "customer",
  "doctor",
  "company",
  "mfg",
  "manufacturer",
  "generic",
  "salt",
  "owner",
  "pharmacist",
  "store",
  "shop",
  "batch",
  "exp",
  "hsn",
  "gst",
  "profit",
];

const GENERIC_KEYS = [
  "genericsalt",
  "genericname",
  "generic",
  "salt",
  "composition",
  "molecule",
  "content",
  "formula",
];
const MFG_KEYS = [
  "manufacturer",
  "mfgname",
  "mfg",
  "companyname",
  "company",
  "brandowner",
  "mktby",
  "make",
];
const PTR_KEYS = [
  "ptr",
  "prate",
  "purchaserate",
  "purchaseprice",
  "purrate",
  "landingcost",
  "landingrate",
  "landing",
  "costprice",
  "netrate",
  "cost",
];
const PTC_KEYS = [
  "ptc",
  "srate",
  "salerate",
  "saleprice",
  "billingrate",
  "billrate",
  "patientrate",
  "patientprice",
  "sellingprice",
  "sellingrate",
  "sellrate",
  "retailrate",
];
const MRP_KEYS = ["mrp", "maxretailprice", "maximumretailprice"];
const STATUS_KEYS = ["stockstatus", "availability", "status", "avail"];
const QTY_KEYS = [
  "closingqty",
  "closingstock",
  "clqty",
  "clstock",
  "currentstock",
  "availqty",
  "balanceqty",
  "quantity",
  "qty",
  "stock",
  "balance",
];

function findColumnIndex(
  normHeaders: string[],
  keys: string[],
  excludeTokens: string[] = []
): number {
  const isExcluded = (h: string) =>
    excludeTokens.some((tok) => h.includes(tok));

  // Pass 1: exact alias match (in priority order)
  for (const k of keys) {
    const idx = normHeaders.findIndex((h) => h === k && !isExcluded(h));
    if (idx !== -1) return idx;
  }
  // Pass 2: safe substring match (in priority order, ignoring short generic keys)
  for (const k of keys) {
    if (k.length < 3) continue;
    const idx = normHeaders.findIndex(
      (h) => h.includes(k) && !isExcluded(h)
    );
    if (idx !== -1) return idx;
  }
  return -1;
}

function isSummaryOrBlankBrand(brand: string): boolean {
  const b = brand.trim().toLowerCase();
  if (!b) return true;
  if (
    b === "total" ||
    b === "grand total" ||
    b === "sub total" ||
    b === "subtotal" ||
    b.startsWith("grand total") ||
    b.startsWith("total ") ||
    b === "-" ||
    b === "--"
  ) {
    return true;
  }
  return false;
}

/**
 * Shared smart matrix parser used by BOTH CSV text uploads and SheetJS Excel workbooks.
 * Scans up to the first 20 rows to automatically skip Marg / Tally / Vyapar title headers,
 * maps all standard aliases, and ignores private columns (Supplier, Batch, Expiry, GST, Profit %, Patient Info).
 */
export function parseStockMatrix(matrix: unknown[][]): {
  rows: ParsedMedicineRow[];
  detectedFormat: string;
  skipped: number;
  columnMap: {
    brand: boolean;
    generic: boolean;
    mfg: boolean;
    ptr: boolean;
    ptc: boolean;
    mrp: boolean;
    status: boolean;
    qty: boolean;
  };
} {
  const nonEmptyRows = matrix.filter((r) =>
    r.some((cell) => String(cell ?? "").trim() !== "")
  );

  if (nonEmptyRows.length === 0) {
    return {
      rows: [],
      detectedFormat: "empty",
      skipped: 0,
      columnMap: {
        brand: false,
        generic: false,
        mfg: false,
        ptr: false,
        ptc: false,
        mrp: false,
        status: false,
        qty: false,
      },
    };
  }

  // Detect actual header row within the first 20 non-empty rows (handles Marg/Tally/Vyapar banner rows)
  let headerRowIdx = -1;
  let bestScore = 0;

  const scanLimit = Math.min(20, nonEmptyRows.length);
  for (let r = 0; r < scanLimit; r++) {
    const norm = nonEmptyRows[r].map((c) => normalizeHeader(String(c ?? "")));
    let score = 0;
    if (findColumnIndex(norm, BRAND_KEYS, PRIVATE_NAME_EXCLUSIONS) !== -1) score += 2;
    if (findColumnIndex(norm, GENERIC_KEYS) !== -1) score += 1;
    if (findColumnIndex(norm, MFG_KEYS) !== -1) score += 1;
    if (findColumnIndex(norm, PTR_KEYS) !== -1) score += 1;
    if (findColumnIndex(norm, PTC_KEYS) !== -1) score += 1;
    if (findColumnIndex(norm, MRP_KEYS) !== -1) score += 1;
    if (findColumnIndex(norm, STATUS_KEYS) !== -1) score += 1;
    if (findColumnIndex(norm, QTY_KEYS) !== -1) score += 1;

    if (score > bestScore && score >= 2) {
      bestScore = score;
      headerRowIdx = r;
    }
  }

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

  if (headerRowIdx >= 0) {
    startRow = headerRowIdx + 1;
    const normHeaders = nonEmptyRows[headerRowIdx].map((c) =>
      normalizeHeader(String(c ?? ""))
    );

    idxBrand = findColumnIndex(normHeaders, BRAND_KEYS, PRIVATE_NAME_EXCLUSIONS);
    idxGeneric = findColumnIndex(normHeaders, GENERIC_KEYS);
    idxMfg = findColumnIndex(normHeaders, MFG_KEYS);
    idxPtr = findColumnIndex(normHeaders, PTR_KEYS, ["profit", "gst", "tax", "mrp"]);
    idxPtc = findColumnIndex(normHeaders, PTC_KEYS, ["profit", "gst", "tax", "purchase", "cost"]);
    idxMrp = findColumnIndex(normHeaders, MRP_KEYS);
    idxStatus = findColumnIndex(normHeaders, STATUS_KEYS);
    idxQty = findColumnIndex(normHeaders, QTY_KEYS, ["amount", "value", "val"]);

    // Fallback: if no explicit Brand column matched, pick first non-empty text column not mapped elsewhere
    if (idxBrand === -1) {
      idxBrand = normHeaders.findIndex(
        (h, i) =>
          h.length > 0 &&
          !PRIVATE_NAME_EXCLUSIONS.some((ex) => h.includes(ex)) &&
          ![idxGeneric, idxMfg, idxPtr, idxPtc, idxMrp, idxStatus, idxQty].includes(i)
      );
    }

    if (normHeaders.some((c) => c.includes("prate") || c.includes("clqty") || c.includes("landing"))) {
      detectedFormat = "Marg ERP Export";
    } else if (normHeaders.some((c) => c.includes("particulars") || c.includes("closingstock"))) {
      detectedFormat = "Tally Export";
    } else if (normHeaders.some((c) => c.includes("itemname") || c.includes("saleprice") || c.includes("billingrate"))) {
      detectedFormat = "Vyapar Export";
    } else {
      detectedFormat = "Auto-Mapped Sheet";
    }
  }

  const rows: ParsedMedicineRow[] = [];
  let skipped = 0;

  for (let i = startRow; i < nonEmptyRows.length; i++) {
    const cols = nonEmptyRows[i];
    const brand = idxBrand >= 0 ? String(cols[idxBrand] ?? "").trim() : "";
    if (isSummaryOrBlankBrand(brand)) {
      skipped++;
      continue;
    }

    const mrp = idxMrp >= 0 ? parsePrice(cols[idxMrp]) : 0;
    const ptr = idxPtr >= 0 ? parsePrice(cols[idxPtr]) : 0;
    const rawPtc = idxPtc >= 0 ? parsePrice(cols[idxPtc]) : 0;
    const ptc = rawPtc > 0 ? rawPtc : mrp;

    const rawStatus = idxStatus >= 0 ? cols[idxStatus] : undefined;
    const rawQty = idxQty >= 0 ? cols[idxQty] : undefined;

    rows.push({
      brand: brand.slice(0, 140),
      generic_salt:
        idxGeneric >= 0 && String(cols[idxGeneric] ?? "").trim()
          ? String(cols[idxGeneric]).trim().slice(0, 200)
          : "-",
      manufacturer:
        idxMfg >= 0 && String(cols[idxMfg] ?? "").trim()
          ? String(cols[idxMfg]).trim().slice(0, 120)
          : "-",
      ptr,
      ptc,
      mrp: mrp > 0 ? mrp : rawPtc,
      status: inferStatus(rawStatus, rawQty),
    });
  }

  return {
    rows,
    detectedFormat,
    skipped,
    columnMap: {
      brand: idxBrand >= 0,
      generic: idxGeneric >= 0,
      mfg: idxMfg >= 0,
      ptr: idxPtr >= 0,
      ptc: idxPtc >= 0,
      mrp: idxMrp >= 0,
      status: idxStatus >= 0,
      qty: idxQty >= 0,
    },
  };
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
  const cleaned = raw.replace(/^\uFEFF/, ""); // Strip UTF-8 BOM from Excel exports
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], detectedFormat: "empty", skipped: 0 };
  }

  const matrix = lines.map(parseCsvLine);
  const res = parseStockMatrix(matrix);
  return {
    rows: res.rows,
    detectedFormat: res.detectedFormat,
    skipped: res.skipped,
  };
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
