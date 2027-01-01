export type ShopType = "retail" | "hospital";
export type ShopTemplate =
  | "emerald"
  | "navy"
  | "teal"
  | "saffron"
  | "indigo"
  | "minimal";
export type PlanTier = "budget" | "starter" | "autosync" | "enterprise";
export type MedicineStatus = "Available" | "Low Stock" | "Out of Stock" | "-";
export type SubscriptionStatus = "active" | "grace" | "suspended";
export type Lang = "en" | "hi";

export type AuditAction =
  | "one_click_confirm"
  | "csv_import"
  | "manual_add"
  | "status_change"
  | "manual_delete"
  | "shop_created"
  | "shop_updated";

export interface Medicine {
  id: string;
  shop_id: string;
  brand: string;
  generic_salt: string;
  manufacturer: string;
  ptr: number;
  ptc: number;
  mrp: number;
  status: MedicineStatus;
  updated_at: string;
  created_at: string;
}

export interface Shop {
  id: string;
  slug: string;
  custom_domain: string | null;
  name: string;
  city: string;
  district: string;
  shop_type: ShopType;
  template: ShopTemplate;
  plan_tier: PlanTier;
  form_20: string;
  form_21: string;
  owner_name: string;
  address: string;
  phone: string;
  email?: string;
  timings: string;
  pharmacist_name: string;
  pharmacist_qual: string;
  uppc_reg_no: string;
  pharmacist_photo_url: string;
  pharmacist_consent: boolean;
  portal_pin_hash?: string;
  subscription_status: SubscriptionStatus;
  renewal_date: string;
  is_published: boolean;
  stock_last_updated: string;
  created_at: string;
  updated_at: string;
}

export interface PublicShop extends Omit<Shop, "portal_pin_hash"> {
  has_portal_pin?: boolean;
}

export interface StockAuditLog {
  id: string;
  shop_id: string;
  action: AuditAction;
  item_count: number;
  performed_by: string;
  summary: string;
  created_at: string;
}

export interface OnboardingRequest {
  id: string;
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
  city: string;
  consent_accepted: boolean;
  status: "pending" | "approved" | "archived";
  generated_shop_id: string | null;
  created_at: string;
}

export interface ShopWithMedicines {
  shop: PublicShop;
  medicines: Medicine[];
  totalMedicines: number;
}
