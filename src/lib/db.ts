import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { hashPin } from "./auth";
import { getDefaultMedicines, slugify } from "./defaults";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import type {
  AuditAction,
  Medicine,
  MedicineStatus,
  OnboardingRequest,
  PlanTier,
  PublicShop,
  Shop,
  ShopTemplate,
  ShopType,
  StockAuditLog,
  SubscriptionStatus,
} from "./types";

// ============================================================================
// LOCAL FILE DATABASE (Automatic fallback when Supabase env vars are empty)
// Uses ./data/local-db.json locally, and gracefully falls back to os.tmpdir()
// + in-memory cache on read-only serverless filesystems (e.g. Netlify/Vercel).
// ============================================================================
const LOCAL_DB_PATH = path.join(process.cwd(), "data", "local-db.json");
const TMP_DB_PATH = path.join(os.tmpdir(), "dawaup-local-db.json");
let memoryDbCache: LocalDatabase | null = null;

interface LocalDatabase {
  shops: Shop[];
  medicines: Medicine[];
  stock_audit_logs: StockAuditLog[];
  onboarding_requests: OnboardingRequest[];
}

function nowIso(): string {
  return new Date().toISOString();
}

function futureDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createInitialSeed(): LocalDatabase {
  const ts = nowIso();
  const shop1Id = "11111111-1111-4111-8111-111111111101";
  const shop2Id = "22222222-2222-4222-8222-222222222202";
  const demoPinHash = hashPin("123456");

  const shops: Shop[] = [
    {
      id: shop1Id,
      slug: "shree-ganesh-medical",
      custom_domain: null,
      name: "Shree Ganesh Medical Store",
      city: "Lucknow",
      district: "Lucknow",
      shop_type: "retail",
      template: "emerald",
      plan_tier: "autosync",
      form_20: "UP32/20/2024/019482",
      form_21: "UP32/21/2024/019483",
      owner_name: "Ramesh Chandra Gupta",
      address:
        "Shop No. 14, Kapoorthala Crossing, Aliganj, Lucknow, Uttar Pradesh - 226024",
      phone: "+91 98390 45120",
      timings: "8:30 AM – 10:30 PM (Open Daily)",
      pharmacist_name: "Anurag Mishra",
      pharmacist_qual: "B.Pharm",
      uppc_reg_no: "UPPC-74821",
      pharmacist_photo_url: "",
      pharmacist_consent: true,
      portal_pin_hash: demoPinHash,
      subscription_status: "active",
      renewal_date: futureDateStr(320),
      is_published: true,
      stock_last_updated: ts,
      created_at: ts,
      updated_at: ts,
    },
    {
      id: shop2Id,
      slug: "arogya-hospital-pharmacy",
      custom_domain: null,
      name: "Arogya Hospital Pharmacy",
      city: "Kanpur",
      district: "Kanpur Nagar",
      shop_type: "hospital",
      template: "navy",
      plan_tier: "enterprise",
      form_20: "UP78/20/2025/008310",
      form_21: "UP78/21/2025/008311",
      owner_name: "Dr. Vivek Awasthi (Arogya Healthcare Pvt. Ltd.)",
      address:
        "Ground Floor, Arogya Multispeciality Hospital, Swaroop Nagar, Kanpur, UP - 208002",
      phone: "+91 94150 77219",
      timings: "24 x 7 Emergency & IPD Pharmacy",
      pharmacist_name: "Priya Srivastava",
      pharmacist_qual: "M.Pharm",
      uppc_reg_no: "UPPC-91204",
      pharmacist_photo_url: "",
      pharmacist_consent: true,
      portal_pin_hash: demoPinHash,
      subscription_status: "active",
      renewal_date: futureDateStr(18),
      is_published: true,
      stock_last_updated: ts,
      created_at: ts,
      updated_at: ts,
    },
  ];

  const baseMeds = getDefaultMedicines();
  const medicines: Medicine[] = [];
  for (const s of shops) {
    baseMeds.forEach((m) => {
      medicines.push({
        id: crypto.randomUUID(),
        shop_id: s.id,
        brand: m.brand,
        generic_salt: m.generic_salt,
        manufacturer: m.manufacturer,
        ptr: m.ptr,
        ptc: m.ptc,
        mrp: m.mrp,
        status: m.status,
        updated_at: ts,
        created_at: ts,
      });
    });
  }

  const stock_audit_logs: StockAuditLog[] = [
    {
      id: crypto.randomUUID(),
      shop_id: shop1Id,
      action: "shop_created",
      item_count: baseMeds.length,
      performed_by: "System Seed",
      summary: "Initial compliance portal seeded with 12 common medicines",
      created_at: ts,
    },
    {
      id: crypto.randomUUID(),
      shop_id: shop2Id,
      action: "csv_import",
      item_count: baseMeds.length,
      performed_by: "System Seed",
      summary: "Hospital PTR/PTC stock sheet imported (12 SKUs)",
      created_at: ts,
    },
  ];

  return {
    shops,
    medicines,
    stock_audit_logs,
    onboarding_requests: [],
  };
}

let writeQueue: Promise<void> = Promise.resolve();
let seedPromise: Promise<LocalDatabase> | null = null;

async function readLocalDb(): Promise<LocalDatabase> {
  if (memoryDbCache) return memoryDbCache;

  for (const candidate of [LOCAL_DB_PATH, TMP_DB_PATH]) {
    try {
      const raw = await fs.readFile(candidate, "utf8");
      const parsed = JSON.parse(raw) as LocalDatabase;
      memoryDbCache = parsed;
      return parsed;
    } catch {
      // try next path
    }
  }

  if (!seedPromise) {
    seedPromise = (async () => {
      const seeded = createInitialSeed();
      memoryDbCache = seeded;
      await writeLocalDb(seeded);
      return seeded;
    })().finally(() => {
      seedPromise = null;
    });
  }
  return seedPromise;
}

async function tryWriteFile(targetPath: string, payload: string): Promise<boolean> {
  try {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    await fs.writeFile(tmpPath, payload, "utf8");
    try {
      await fs.rename(tmpPath, targetPath);
    } catch {
      await fs.writeFile(targetPath, payload, "utf8");
      await fs.unlink(tmpPath).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

async function writeLocalDb(db: LocalDatabase): Promise<void> {
  memoryDbCache = db;
  const payload = JSON.stringify(db, null, 2);
  const wroteLocal = await tryWriteFile(LOCAL_DB_PATH, payload);
  if (!wroteLocal) {
    // Read-only serverless filesystem fallback (Netlify / Vercel without Supabase yet)
    await tryWriteFile(TMP_DB_PATH, payload);
  }
}

async function mutateLocalDb<T>(fn: (db: LocalDatabase) => T | Promise<T>): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = await readLocalDb();
    result = await fn(db);
    await writeLocalDb(db);
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

function toPublicShop(s: Shop): PublicShop {
  const { portal_pin_hash, ...rest } = s;
  return {
    ...rest,
    has_portal_pin: Boolean(portal_pin_hash),
  };
}

function normalizeMedicine(m: Record<string, unknown>): Medicine {
  return {
    id: String(m.id),
    shop_id: String(m.shop_id),
    brand: String(m.brand || ""),
    generic_salt: String(m.generic_salt || "-"),
    manufacturer: String(m.manufacturer || "-"),
    ptr: Number(m.ptr ?? 0),
    ptc: Number(m.ptc ?? 0),
    mrp: Number(m.mrp ?? 0),
    status: (m.status as MedicineStatus) || "Available",
    updated_at: String(m.updated_at || nowIso()),
    created_at: String(m.created_at || nowIso()),
  };
}

async function ensureUniqueSlug(desired: string): Promise<string> {
  const base = slugify(desired);
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let candidate = base;
    for (let i = 0; i < 20; i++) {
      const { data } = await sb
        .from("shops")
        .select("id")
        .eq("slug", candidate)
        .maybeSingle();
      if (!data) return candidate;
      candidate = `${base}-${i + 2}`;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  const db = await readLocalDb();
  const existing = new Set(db.shops.map((s) => s.slug));
  if (!existing.has(base)) return base;
  let i = 2;
  while (existing.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

// ============================================================================
// SHOPS REPOSITORY
// ============================================================================
// Lightweight column list for dashboard/shops tables (omits PIN hash & photo payload)
const SHOP_LIST_COLUMNS =
  "id,slug,custom_domain,name,city,district,shop_type,template,plan_tier,form_20,form_21,owner_name,address,phone,timings,pharmacist_name,pharmacist_qual,uppc_reg_no,pharmacist_consent,subscription_status,renewal_date,is_published,stock_last_updated,created_at,updated_at";

export async function listShops(): Promise<PublicShop[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shops")
      .select(SHOP_LIST_COLUMNS)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data || []) as Omit<PublicShop, "pharmacist_photo_url">[]).map((s) => ({
      ...s,
      pharmacist_photo_url: "",
    }));
  }

  const db = await readLocalDb();
  return [...db.shops]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((s) => ({
      ...toPublicShop(s),
      pharmacist_photo_url: "",
    }));
}

export async function getShopBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean }
): Promise<PublicShop | null> {
  const raw = await getShopWithSecretsBySlug(slug);
  if (!raw) return null;
  if (!options?.includeUnpublished && (!raw.is_published || raw.subscription_status === "suspended")) {
    return null;
  }
  return toPublicShop(raw);
}

export async function getShopWithSecretsBySlug(slug: string): Promise<Shop | null> {
  const clean = slug.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shops")
      .select("*")
      .eq("slug", clean)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Shop) || null;
  }

  const db = await readLocalDb();
  return db.shops.find((s) => s.slug.toLowerCase() === clean) || null;
}

export async function getShopByCustomDomain(domain: string): Promise<PublicShop | null> {
  const clean = domain.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data } = await sb
      .from("shops")
      .select("*")
      .eq("custom_domain", clean)
      .eq("is_published", true)
      .maybeSingle();
    return data ? toPublicShop(data as Shop) : null;
  }
  const db = await readLocalDb();
  const found = db.shops.find(
    (s) => s.custom_domain && s.custom_domain.toLowerCase() === clean && s.is_published
  );
  return found ? toPublicShop(found) : null;
}

export async function getShopById(id: string): Promise<PublicShop | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shops")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    return toPublicShop(data as Shop);
  }
  const db = await readLocalDb();
  const found = db.shops.find((s) => s.id === id);
  return found ? toPublicShop(found) : null;
}

export interface CreateShopInput {
  slug?: string;
  custom_domain?: string | null;
  name: string;
  city?: string;
  district?: string;
  shop_type?: ShopType;
  template?: ShopTemplate;
  plan_tier?: PlanTier;
  form_20: string;
  form_21: string;
  owner_name: string;
  address: string;
  phone: string;
  email?: string;
  timings?: string;
  pharmacist_name: string;
  pharmacist_qual?: string;
  uppc_reg_no: string;
  pharmacist_photo_url?: string;
  pharmacist_consent?: boolean;
  portal_pin?: string;
  subscription_status?: SubscriptionStatus;
  renewal_date?: string;
  is_published?: boolean;
  seed_medicines?: boolean;
  performed_by?: string;
}

export async function createShop(input: CreateShopInput): Promise<PublicShop> {
  const slug = await ensureUniqueSlug(input.slug || input.name);
  const ts = nowIso();
  const pinHash =
    input.portal_pin && /^\d{6}$/.test(input.portal_pin.trim())
      ? hashPin(input.portal_pin.trim())
      : hashPin("123456");
  const shopType: ShopType = input.shop_type || "retail";

  const shopRow: Omit<Shop, "id"> = {
    slug,
    custom_domain: input.custom_domain?.trim() || null,
    name: input.name.trim(),
    city: (input.city || "Uttar Pradesh").trim(),
    district: (input.district || "").trim(),
    shop_type: shopType,
    template: input.template || "emerald",
    plan_tier: input.plan_tier || (shopType === "hospital" ? "enterprise" : "autosync"),
    form_20: input.form_20.trim(),
    form_21: input.form_21.trim(),
    owner_name: input.owner_name.trim(),
    address: input.address.trim(),
    phone: input.phone.trim(),
    email: (input.email || "").trim().toLowerCase(),
    timings: (
      input.timings ||
      (shopType === "hospital" ? "24 x 7 Pharmacy" : "9:00 AM – 10:00 PM")
    ).trim(),
    pharmacist_name: input.pharmacist_name.trim(),
    pharmacist_qual: (input.pharmacist_qual || "B.Pharm / D.Pharm").trim(),
    uppc_reg_no: input.uppc_reg_no.trim(),
    pharmacist_photo_url: input.pharmacist_photo_url || "",
    pharmacist_consent: input.pharmacist_consent ?? true,
    portal_pin_hash: pinHash,
    subscription_status: input.subscription_status || "active",
    renewal_date: input.renewal_date || futureDateStr(365),
    is_published: input.is_published ?? true,
    stock_last_updated: ts,
    created_at: ts,
    updated_at: ts,
  };

  // Never auto-seed 12 fake medicines on new stores; keep BLANK unless user uploads Excel/CSV
  const seedMeds = input.seed_medicines === true ? getDefaultMedicines() : [];

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let { data, error } = await sb
      .from("shops")
      .insert(shopRow)
      .select("*")
      .single();
    // Graceful fallback if migrate_email.sql hasn't been executed yet in Supabase
    if (error && error.message.toLowerCase().includes("email")) {
      const { email: _omitEmail, ...withoutEmail } = shopRow;
      void _omitEmail;
      const retry = await sb
        .from("shops")
        .insert(withoutEmail)
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);
    const created = data as Shop;

    if (seedMeds.length > 0) {
      await sb.from("medicines").insert(
        seedMeds.map((m) => ({
          shop_id: created.id,
          ...m,
        }))
      );
    }

    await sb.from("stock_audit_logs").insert({
      shop_id: created.id,
      action: "shop_created",
      item_count: seedMeds.length,
      performed_by: input.performed_by || "Master Admin",
      summary: `Created ${created.name} (${created.shop_type}) with ${seedMeds.length} starter items`,
    });

    return toPublicShop(created);
  }

  return mutateLocalDb((db) => {
    const created: Shop = {
      id: crypto.randomUUID(),
      ...shopRow,
    };
    db.shops.unshift(created);
    if (seedMeds.length > 0) {
      for (const m of seedMeds) {
        db.medicines.push({
          id: crypto.randomUUID(),
          shop_id: created.id,
          ...m,
          updated_at: ts,
          created_at: ts,
        });
      }
    }
    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: created.id,
      action: "shop_created",
      item_count: seedMeds.length,
      performed_by: input.performed_by || "Master Admin",
      summary: `Created ${created.name} (${created.shop_type}) with ${seedMeds.length} starter items`,
      created_at: ts,
    });
    return toPublicShop(created);
  });
}

export interface UpdateShopInput {
  name?: string;
  custom_domain?: string | null;
  city?: string;
  district?: string;
  shop_type?: ShopType;
  template?: ShopTemplate;
  plan_tier?: PlanTier;
  form_20?: string;
  form_21?: string;
  owner_name?: string;
  address?: string;
  phone?: string;
  email?: string;
  timings?: string;
  pharmacist_name?: string;
  pharmacist_qual?: string;
  uppc_reg_no?: string;
  pharmacist_photo_url?: string;
  pharmacist_consent?: boolean;
  portal_pin?: string;
  subscription_status?: SubscriptionStatus;
  renewal_date?: string;
  is_published?: boolean;
  performed_by?: string;
}

export async function updateShop(
  slug: string,
  input: UpdateShopInput
): Promise<PublicShop | null> {
  const { performed_by, portal_pin, ...rest } = input;
  const patch: Partial<Shop> = {
    ...rest,
    updated_at: nowIso(),
  };
  if (portal_pin && /^\d{6}$/.test(portal_pin.trim())) {
    patch.portal_pin_hash = hashPin(portal_pin.trim());
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let { data, error } = await sb
      .from("shops")
      .update(patch)
      .eq("slug", slug.trim().toLowerCase())
      .select("*")
      .maybeSingle();
    if (error && error.message.toLowerCase().includes("email")) {
      const { email: _omitEmail, ...withoutEmail } = patch;
      void _omitEmail;
      const retry = await sb
        .from("shops")
        .update(withoutEmail)
        .eq("slug", slug.trim().toLowerCase())
        .select("*")
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);
    if (!data) return null;

    await sb.from("stock_audit_logs").insert({
      shop_id: data.id,
      action: "shop_updated",
      item_count: 0,
      performed_by: performed_by || "Master Admin",
      summary: `Updated store details/settings (${Object.keys(rest).join(", ")})`,
    });

    return toPublicShop(data as Shop);
  }

  return mutateLocalDb((db) => {
    const shop = db.shops.find((s) => s.slug.toLowerCase() === slug.trim().toLowerCase());
    if (!shop) return null;
    Object.assign(shop, patch);
    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shop.id,
      action: "shop_updated",
      item_count: 0,
      performed_by: performed_by || "Master Admin",
      summary: `Updated store details/settings (${Object.keys(rest).join(", ")})`,
      created_at: nowIso(),
    });
    return toPublicShop(shop);
  });
}

export async function deleteShop(slug: string): Promise<boolean> {
  const clean = slug.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shops")
      .delete()
      .eq("slug", clean)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  return mutateLocalDb((db) => {
    const idx = db.shops.findIndex((s) => s.slug.toLowerCase() === clean);
    if (idx === -1) return false;
    const [removed] = db.shops.splice(idx, 1);
    db.medicines = db.medicines.filter((m) => m.shop_id !== removed.id);
    db.stock_audit_logs = db.stock_audit_logs.filter((l) => l.shop_id !== removed.id);
    return true;
  });
}

// ============================================================================
// MEDICINES REPOSITORY
// ============================================================================
export async function listMedicines(
  shopId: string,
  params?: { search?: string; status?: string; limit?: number }
): Promise<Medicine[]> {
  const q = (params?.search || "").trim().toLowerCase();
  const status = params?.status && params.status !== "all" ? params.status : "";
  const limit = params?.limit ?? 1000;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let query = sb
      .from("medicines")
      .select("id,shop_id,brand,generic_salt,manufacturer,ptr,ptc,mrp,status,updated_at,created_at")
      .eq("shop_id", shopId)
      .order("brand", { ascending: true })
      .limit(limit);

    if (status) {
      query = query.eq("status", status);
    }
    if (q) {
      const escaped = q.replace(/[%_,()]/g, "");
      query = query.or(
        `brand.ilike.%${escaped}%,generic_salt.ilike.%${escaped}%,manufacturer.ilike.%${escaped}%`
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map((row) => normalizeMedicine(row as Record<string, unknown>));
  }

  const db = await readLocalDb();
  return db.medicines
    .filter((m) => {
      if (m.shop_id !== shopId) return false;
      if (status && m.status !== status) return false;
      if (q) {
        return (
          m.brand.toLowerCase().includes(q) ||
          m.generic_salt.toLowerCase().includes(q) ||
          m.manufacturer.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .slice(0, limit);
}

export async function addMedicine(
  shopId: string,
  input: {
    brand: string;
    generic_salt?: string;
    manufacturer?: string;
    ptr?: number;
    ptc?: number;
    mrp?: number;
    status?: MedicineStatus;
    performed_by?: string;
  }
): Promise<Medicine> {
  const ts = nowIso();
  const row = {
    shop_id: shopId,
    brand: input.brand.trim(),
    generic_salt: (input.generic_salt || "-").trim(),
    manufacturer: (input.manufacturer || "-").trim(),
    ptr: Number(input.ptr || 0),
    ptc: Number(input.ptc || 0),
    mrp: Number(input.mrp || 0),
    status: (input.status || "Available") as MedicineStatus,
  };

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("medicines")
      .insert(row)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await Promise.all([
      sb
        .from("shops")
        .update({ stock_last_updated: ts })
        .eq("id", shopId),
      sb.from("stock_audit_logs").insert({
        shop_id: shopId,
        action: "manual_add",
        item_count: 1,
        performed_by: input.performed_by || "Master Admin",
        summary: `Added medicine: ${row.brand} (${row.status})`,
      }),
    ]);
    return normalizeMedicine(data as Record<string, unknown>);
  }

  return mutateLocalDb((db) => {
    const med: Medicine = {
      id: crypto.randomUUID(),
      ...row,
      updated_at: ts,
      created_at: ts,
    };
    db.medicines.unshift(med);
    const shop = db.shops.find((s) => s.id === shopId);
    if (shop) {
      shop.stock_last_updated = ts;
      shop.updated_at = ts;
    }
    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shopId,
      action: "manual_add",
      item_count: 1,
      performed_by: input.performed_by || "Master Admin",
      summary: `Added medicine: ${row.brand} (${row.status})`,
      created_at: ts,
    });
    return med;
  });
}

export async function updateMedicine(
  shopId: string,
  medicineId: string,
  input: {
    brand?: string;
    generic_salt?: string;
    manufacturer?: string;
    ptr?: number;
    ptc?: number;
    mrp?: number;
    status?: MedicineStatus;
    performed_by?: string;
  }
): Promise<Medicine | null> {
  const { performed_by, ...patch } = input;
  const ts = nowIso();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("medicines")
      .update({ ...patch, updated_at: ts })
      .eq("id", medicineId)
      .eq("shop_id", shopId)
      .select("id,shop_id,brand,generic_salt,manufacturer,ptr,ptc,mrp,status,updated_at,created_at")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;

    await Promise.all([
      sb
        .from("shops")
        .update({ stock_last_updated: ts })
        .eq("id", shopId),
      sb.from("stock_audit_logs").insert({
        shop_id: shopId,
        action: "status_change",
        item_count: 1,
        performed_by: performed_by || "Master Admin",
        summary: `Updated ${data.brand} → ${data.status}`,
      }),
    ]);
    return normalizeMedicine(data as Record<string, unknown>);
  }

  return mutateLocalDb((db) => {
    const med = db.medicines.find((m) => m.id === medicineId && m.shop_id === shopId);
    if (!med) return null;
    Object.assign(med, patch, { updated_at: ts });
    const shop = db.shops.find((s) => s.id === shopId);
    if (shop) {
      shop.stock_last_updated = ts;
      shop.updated_at = ts;
    }
    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shopId,
      action: "status_change",
      item_count: 1,
      performed_by: performed_by || "Master Admin",
      summary: `Updated ${med.brand} → ${med.status}`,
      created_at: ts,
    });
    return med;
  });
}

export async function deleteMedicine(
  shopId: string,
  medicineId: string,
  performedBy?: string
): Promise<boolean> {
  const ts = nowIso();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("medicines")
      .delete()
      .eq("id", medicineId)
      .eq("shop_id", shopId)
      .select("id, brand")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return false;
    await sb.from("stock_audit_logs").insert({
      shop_id: shopId,
      action: "manual_delete",
      item_count: 1,
      performed_by: performedBy || "Master Admin",
      summary: `Removed medicine: ${data.brand}`,
    });
    return true;
  }

  return mutateLocalDb((db) => {
    const idx = db.medicines.findIndex((m) => m.id === medicineId && m.shop_id === shopId);
    if (idx === -1) return false;
    const [removed] = db.medicines.splice(idx, 1);
    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shopId,
      action: "manual_delete",
      item_count: 1,
      performed_by: performedBy || "Master Admin",
      summary: `Removed medicine: ${removed.brand}`,
      created_at: ts,
    });
    return true;
  });
}

function normalizeBrandKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function replaceMedicinesBulk(
  shopId: string,
  rows: Array<{
    brand: string;
    generic_salt: string;
    manufacturer: string;
    ptr: number;
    ptc: number;
    mrp: number;
    status: MedicineStatus;
  }>,
  meta: {
    mode: "replace" | "append" | "merge";
    detectedFormat: string;
    performed_by?: string;
  }
): Promise<{
  imported: number;
  updated: number;
  added: number;
  stock_last_updated: string;
}> {
  const ts = nowIso();

  // Deduplicate incoming rows by brand name in merge mode (last row wins)
  const dedupedRows =
    meta.mode === "merge"
      ? Array.from(
          rows.reduce((map, r) => {
            map.set(normalizeBrandKey(r.brand), r);
            return map;
          }, new Map<string, (typeof rows)[number]>()).values()
        )
      : rows;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let updatedCount = 0;
    let addedCount = 0;

    if (meta.mode === "replace") {
      const { error: delErr } = await sb
        .from("medicines")
        .delete()
        .eq("shop_id", shopId);
      if (delErr) throw new Error(delErr.message);

      const chunkSize = 500;
      for (let i = 0; i < dedupedRows.length; i += chunkSize) {
        const chunk = dedupedRows.slice(i, i + chunkSize).map((r) => ({
          shop_id: shopId,
          ...r,
        }));
        const { error: insErr } = await sb.from("medicines").insert(chunk);
        if (insErr) throw new Error(insErr.message);
      }
      addedCount = dedupedRows.length;
    } else if (meta.mode === "merge") {
      const { data: existing, error: fetchErr } = await sb
        .from("medicines")
        .select("id, brand")
        .eq("shop_id", shopId)
        .limit(10000);
      if (fetchErr) throw new Error(fetchErr.message);

      const existingMap = new Map<string, string>();
      for (const m of existing || []) {
        existingMap.set(normalizeBrandKey(String(m.brand || "")), String(m.id));
      }

      const toInsert: Array<{ shop_id: string } & (typeof rows)[number]> = [];
      const toUpdate: Array<{ id: string; row: (typeof rows)[number] }> = [];

      for (const r of dedupedRows) {
        const matchId = existingMap.get(normalizeBrandKey(r.brand));
        if (matchId) {
          toUpdate.push({ id: matchId, row: r });
        } else {
          toInsert.push({ shop_id: shopId, ...r });
        }
      }

      // Insert new medicines in chunks of 500
      const chunkSize = 500;
      for (let i = 0; i < toInsert.length; i += chunkSize) {
        const { error: insErr } = await sb
          .from("medicines")
          .insert(toInsert.slice(i, i + chunkSize));
        if (insErr) throw new Error(insErr.message);
      }
      addedCount = toInsert.length;

      // Update matched existing medicines in fast parallel batches of 25
      const batchSize = 25;
      for (let i = 0; i < toUpdate.length; i += batchSize) {
        const batch = toUpdate.slice(i, i + batchSize);
        const results = await Promise.all(
          batch.map(({ id, row }) =>
            sb
              .from("medicines")
              .update({
                brand: row.brand,
                generic_salt: row.generic_salt,
                manufacturer: row.manufacturer,
                ptr: row.ptr,
                ptc: row.ptc,
                mrp: row.mrp,
                status: row.status,
                updated_at: ts,
              })
              .eq("id", id)
              .eq("shop_id", shopId)
          )
        );
        const firstErr = results.find((r) => r.error)?.error;
        if (firstErr) throw new Error(firstErr.message);
      }
      updatedCount = toUpdate.length;
    } else {
      // append mode: always insert as new rows
      const chunkSize = 500;
      for (let i = 0; i < dedupedRows.length; i += chunkSize) {
        const chunk = dedupedRows.slice(i, i + chunkSize).map((r) => ({
          shop_id: shopId,
          ...r,
        }));
        const { error: insErr } = await sb.from("medicines").insert(chunk);
        if (insErr) throw new Error(insErr.message);
      }
      addedCount = dedupedRows.length;
    }

    const summary =
      meta.mode === "merge"
        ? `Smart merge: updated ${updatedCount}, added ${addedCount} medicines via ${meta.detectedFormat}`
        : `${meta.mode === "replace" ? "Replaced" : "Appended"} ${addedCount} medicines via ${meta.detectedFormat}`;

    await Promise.all([
      sb.from("shops").update({ stock_last_updated: ts }).eq("id", shopId),
      sb.from("stock_audit_logs").insert({
        shop_id: shopId,
        action: "csv_import",
        item_count: updatedCount + addedCount,
        performed_by: meta.performed_by || "Master Admin",
        summary,
      }),
    ]);

    return {
      imported: updatedCount + addedCount,
      updated: updatedCount,
      added: addedCount,
      stock_last_updated: ts,
    };
  }

  return mutateLocalDb((db) => {
    let updatedCount = 0;
    let addedCount = 0;

    if (meta.mode === "replace") {
      db.medicines = db.medicines.filter((m) => m.shop_id !== shopId);
      const inserted: Medicine[] = dedupedRows.map((r) => ({
        id: crypto.randomUUID(),
        shop_id: shopId,
        ...r,
        updated_at: ts,
        created_at: ts,
      }));
      db.medicines.unshift(...inserted);
      addedCount = inserted.length;
    } else if (meta.mode === "merge") {
      const existingMap = new Map<string, Medicine>();
      for (const m of db.medicines) {
        if (m.shop_id === shopId) {
          existingMap.set(normalizeBrandKey(m.brand), m);
        }
      }
      const inserted: Medicine[] = [];
      for (const r of dedupedRows) {
        const match = existingMap.get(normalizeBrandKey(r.brand));
        if (match) {
          Object.assign(match, r, { updated_at: ts });
          updatedCount++;
        } else {
          inserted.push({
            id: crypto.randomUUID(),
            shop_id: shopId,
            ...r,
            updated_at: ts,
            created_at: ts,
          });
          addedCount++;
        }
      }
      if (inserted.length > 0) db.medicines.unshift(...inserted);
    } else {
      const inserted: Medicine[] = dedupedRows.map((r) => ({
        id: crypto.randomUUID(),
        shop_id: shopId,
        ...r,
        updated_at: ts,
        created_at: ts,
      }));
      db.medicines.unshift(...inserted);
      addedCount = inserted.length;
    }

    const shop = db.shops.find((s) => s.id === shopId);
    if (shop) {
      shop.stock_last_updated = ts;
      shop.updated_at = ts;
    }

    const summary =
      meta.mode === "merge"
        ? `Smart merge: updated ${updatedCount}, added ${addedCount} medicines via ${meta.detectedFormat}`
        : `${meta.mode === "replace" ? "Replaced" : "Appended"} ${addedCount} medicines via ${meta.detectedFormat}`;

    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shopId,
      action: "csv_import",
      item_count: updatedCount + addedCount,
      performed_by: meta.performed_by || "Master Admin",
      summary,
      created_at: ts,
    });

    return {
      imported: updatedCount + addedCount,
      updated: updatedCount,
      added: addedCount,
      stock_last_updated: ts,
    };
  });
}

export async function confirmWeeklyStock(
  shopId: string,
  performedBy = "Master Admin"
): Promise<{ stock_last_updated: string; item_count: number }> {
  const ts = nowIso();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { count } = await sb
      .from("medicines")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId);

    const itemCount = count ?? 0;
    // Run shop update and audit log in parallel (saves round-trip latency)
    await Promise.all([
      sb.from("shops").update({ stock_last_updated: ts }).eq("id", shopId),
      sb.from("stock_audit_logs").insert({
        shop_id: shopId,
        action: "one_click_confirm",
        item_count: itemCount,
        performed_by: performedBy,
        summary: `Weekly stock confirmed unchanged (${itemCount} items)`,
      }),
    ]);

    return { stock_last_updated: ts, item_count: itemCount };
  }

  return mutateLocalDb((db) => {
    const shop = db.shops.find((s) => s.id === shopId);
    if (!shop) throw new Error("Shop not found");
    const itemCount = db.medicines.filter((m) => m.shop_id === shopId).length;
    shop.stock_last_updated = ts;
    shop.updated_at = ts;

    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shopId,
      action: "one_click_confirm",
      item_count: itemCount,
      performed_by: performedBy,
      summary: `Weekly stock confirmed unchanged (${itemCount} items)`,
      created_at: ts,
    });

    return { stock_last_updated: ts, item_count: itemCount };
  });
}

// ============================================================================
// AUDIT LOGS
// ============================================================================
export async function listAuditLogs(
  shopId: string,
  limit = 100
): Promise<StockAuditLog[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("stock_audit_logs")
      .select("*")
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data || []) as StockAuditLog[];
  }

  const db = await readLocalDb();
  return db.stock_audit_logs
    .filter((l) => l.shop_id === shopId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

export async function addAuditLog(
  shopId: string,
  action: AuditAction,
  itemCount: number,
  performedBy: string,
  summary: string
): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    await sb.from("stock_audit_logs").insert({
      shop_id: shopId,
      action,
      item_count: itemCount,
      performed_by: performedBy,
      summary,
    });
    return;
  }

  await mutateLocalDb((db) => {
    db.stock_audit_logs.unshift({
      id: crypto.randomUUID(),
      shop_id: shopId,
      action,
      item_count: itemCount,
      performed_by: performedBy,
      summary,
      created_at: nowIso(),
    });
  });
}

// ============================================================================
// ONBOARDING REQUESTS (Public landing form -> creates shop immediately + logs lead)
// ============================================================================
export interface SubmitOnboardingInput {
  store_name: string;
  shop_type: ShopType;
  template: ShopTemplate;
  plan_tier: PlanTier;
  phone: string;
  email?: string;
  form_20: string;
  form_21: string;
  owner_name: string;
  pharmacist_name: string;
  uppc_reg_no: string;
  address: string;
  city?: string;
  pharmacist_photo_url?: string;
  consent_accepted: boolean;
}

export async function submitOnboardingRequest(
  input: SubmitOnboardingInput
): Promise<{ request: OnboardingRequest; shop: PublicShop }> {
  // Create shop as DRAFT (unpublished) with ZERO default medicines until Admin approves!
  const shop = await createShop({
    name: input.store_name,
    city: input.city || "Uttar Pradesh",
    shop_type: input.shop_type,
    template: input.template,
    plan_tier: input.plan_tier,
    phone: input.phone,
    email: input.email || "",
    form_20: input.form_20,
    form_21: input.form_21,
    owner_name: input.owner_name,
    pharmacist_name: input.pharmacist_name,
    uppc_reg_no: input.uppc_reg_no,
    address: input.address,
    pharmacist_photo_url: input.pharmacist_photo_url || "",
    pharmacist_consent: input.consent_accepted,
    is_published: false,
    seed_medicines: false,
    performed_by: "Public Onboarding Form",
  });

  const ts = nowIso();
  const reqRow: Omit<OnboardingRequest, "id"> = {
    store_name: input.store_name.trim(),
    shop_type: input.shop_type,
    template: input.template,
    plan_tier: input.plan_tier,
    phone: input.phone.trim(),
    email: (input.email || "").trim().toLowerCase(),
    form_20: input.form_20.trim(),
    form_21: input.form_21.trim(),
    owner_name: input.owner_name.trim(),
    pharmacist_name: input.pharmacist_name.trim(),
    uppc_reg_no: input.uppc_reg_no.trim(),
    address: input.address.trim(),
    city: (input.city || "Uttar Pradesh").trim(),
    consent_accepted: input.consent_accepted,
    status: "pending",
    generated_shop_id: shop.id,
    created_at: ts,
  };

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let { data, error } = await sb
      .from("onboarding_requests")
      .insert(reqRow)
      .select("*")
      .single();
    // Graceful fallback if migrate_email.sql hasn't been executed yet in Supabase
    if (error && error.message.toLowerCase().includes("email")) {
      const { email: _omitEmail, ...withoutEmail } = reqRow;
      void _omitEmail;
      const retry = await sb
        .from("onboarding_requests")
        .insert(withoutEmail)
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw new Error(error.message);
    return { request: data as OnboardingRequest, shop };
  }

  const request = await mutateLocalDb((db) => {
    const created: OnboardingRequest = {
      id: crypto.randomUUID(),
      ...reqRow,
    };
    db.onboarding_requests.unshift(created);
    return created;
  });

  return { request, shop };
}

export async function countPendingOnboardingRequests(): Promise<number> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { count, error } = await sb
      .from("onboarding_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    if (error) return 0;
    return count ?? 0;
  }

  const db = await readLocalDb();
  return db.onboarding_requests.filter((r) => r.status === "pending").length;
}

export async function listOnboardingRequests(): Promise<OnboardingRequest[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("onboarding_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as OnboardingRequest[];
  }

  const db = await readLocalDb();
  return [...db.onboarding_requests].sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
}

export async function updateOnboardingStatus(
  id: string,
  status: "pending" | "approved" | "archived"
): Promise<OnboardingRequest | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("onboarding_requests")
      .update({ status })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;

    // Publish shop LIVE when approved; unpublish if archived
    const req = data as OnboardingRequest;
    if (req.generated_shop_id) {
      if (status === "approved") {
        await sb
          .from("shops")
          .update({ is_published: true, subscription_status: "active" })
          .eq("id", req.generated_shop_id);
      } else if (status === "archived") {
        await sb
          .from("shops")
          .update({ is_published: false })
          .eq("id", req.generated_shop_id);
      }
    }

    return req;
  }

  return mutateLocalDb((db) => {
    const found = db.onboarding_requests.find((r) => r.id === id);
    if (!found) return null;
    found.status = status;
    if (found.generated_shop_id) {
      const shop = db.shops.find((s) => s.id === found.generated_shop_id);
      if (shop) {
        if (status === "approved") {
          shop.is_published = true;
          shop.subscription_status = "active";
        } else if (status === "archived") {
          shop.is_published = false;
        }
        shop.updated_at = nowIso();
      }
    }
    return found;
  });
}

export async function deleteOnboardingRequest(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("onboarding_requests")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  return mutateLocalDb((db) => {
    const idx = db.onboarding_requests.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    db.onboarding_requests.splice(idx, 1);
    return true;
  });
}
