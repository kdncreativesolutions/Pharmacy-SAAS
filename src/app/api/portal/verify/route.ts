import { NextRequest, NextResponse } from "next/server";
import {
  createPortalSessionToken,
  PORTAL_COOKIE_NAME,
  verifyPin,
} from "@/lib/auth";
import { getShopWithSecretsBySlug } from "@/lib/db";
import { getPlanFeatures } from "@/lib/defaults";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body?.slug || "").trim().toLowerCase();
    const pin = String(body?.pin || "").trim();

    if (!slug || !pin) {
      return NextResponse.json({ error: "Slug and PIN are required" }, { status: 400 });
    }
    if (!/^\d{6}$/.test(pin)) {
      return NextResponse.json(
        { error: "PIN must be exactly 6 numeric digits" },
        { status: 400 }
      );
    }

    const shop = await getShopWithSecretsBySlug(slug);
    if (!shop) {
      return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
    }
    if (!getPlanFeatures(shop.plan_tier).excelUpload) {
      return NextResponse.json(
        {
          error:
            "Owner Login Portal is available only on Retail Auto-Sync & Hospital Enterprise plans.",
        },
        { status: 403 }
      );
    }

    if (!verifyPin(pin, shop.portal_pin_hash)) {
      return NextResponse.json({ error: "Incorrect 6-digit PIN" }, { status: 401 });
    }

    const token = createPortalSessionToken(shop.slug, shop.id);
    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";
    const res = NextResponse.json({
      ok: true,
      shop: {
        id: shop.id,
        slug: shop.slug,
        name: shop.name,
        stock_last_updated: shop.stock_last_updated,
      },
    });
    res.cookies.set(PORTAL_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Unable to verify PIN" }, { status: 400 });
  }
}
