import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "mv_admin_session";
export const PORTAL_COOKIE_NAME = "mv_portal_session";

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "medverify-dev-secret-change-in-production-32-chars-min"
  );
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin123";
}

export function hashPin(pin: string): string {
  return crypto.createHash("sha256").update(pin.trim()).digest("hex");
}

export function verifyPin(pin: string, expectedHash?: string): boolean {
  if (!pin || !expectedHash) return false;
  const candidate = hashPin(pin);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(candidate, "hex"),
      Buffer.from(expectedHash, "hex")
    );
  } catch {
    return false;
  }
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

function createToken(data: Record<string, unknown>, ttlSeconds: number): string {
  const payloadObj = {
    ...data,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

function readToken<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = signPayload(payload);
  try {
    const valid = crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expectedSig)
    );
    if (!valid) return null;
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export const ADMIN_SESSION_TTL_SECONDS = 60 * 20; // 20 minutes

export function createAdminSessionToken(): string {
  return createToken({ role: "admin" }, ADMIN_SESSION_TTL_SECONDS);
}

export function createPortalSessionToken(slug: string, shopId: string): string {
  return createToken({ role: "portal", slug, shopId }, 60 * 60 * 12); // 12 hrs
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const data = readToken<{ role?: string }>(token);
  return data?.role === "admin";
}

export async function getAdminSessionRemainingSeconds(): Promise<number> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const data = readToken<{ role?: string; exp?: number }>(token);
  if (!data || data.role !== "admin" || !data.exp) return 0;
  return Math.max(0, data.exp - Math.floor(Date.now() / 1000));
}

export async function getPortalSession(
  expectedSlug?: string
): Promise<{ slug: string; shopId: string } | null> {
  const store = await cookies();
  const token = store.get(PORTAL_COOKIE_NAME)?.value;
  const data = readToken<{ role?: string; slug?: string; shopId?: string }>(token);
  if (!data || data.role !== "portal" || !data.slug || !data.shopId) return null;
  if (expectedSlug && data.slug !== expectedSlug) return null;
  return { slug: data.slug, shopId: data.shopId };
}

export function safeComparePassword(input: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
