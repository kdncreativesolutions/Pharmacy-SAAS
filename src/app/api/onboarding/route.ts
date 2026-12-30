import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { listOnboardingRequests, submitOnboardingRequest } from "@/lib/db";
import {
  buildWhatsAppDeliveryMessage,
  getShopPublicUrl,
  getSubdomainDisplayUrl,
} from "@/lib/defaults";

const onboardingSchema = z.object({
  store_name: z.string().min(2).max(160),
  shop_type: z.enum(["retail", "hospital"]).default("retail"),
  template: z.enum(["emerald", "navy", "minimal"]).default("emerald"),
  plan_tier: z.enum(["budget", "starter", "autosync", "enterprise"]).default("autosync"),
  phone: z.string().min(7).max(25),
  form_20: z.string().min(3).max(80),
  form_21: z.string().min(3).max(80),
  owner_name: z.string().min(2).max(120),
  pharmacist_name: z.string().min(2).max(120),
  uppc_reg_no: z.string().min(2).max(60),
  address: z.string().min(5).max(300),
  city: z.string().max(80).optional(),
  consent_accepted: z.boolean().default(true),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const requests = await listOnboardingRequests();
  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = onboardingSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all required fields.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { request, shop } = await submitOnboardingRequest(parsed.data);
    const liveUrl = getShopPublicUrl(shop.slug, shop.custom_domain);
    const subdomainUrl = getSubdomainDisplayUrl(shop.slug);
    const whatsappMessage = buildWhatsAppDeliveryMessage(shop, liveUrl);

    return NextResponse.json(
      {
        request,
        shop,
        liveUrl,
        subdomainUrl,
        whatsappMessage,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create shop";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
