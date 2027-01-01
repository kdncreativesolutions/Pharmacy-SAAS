import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  listOnboardingRequests,
  replaceMedicinesBulk,
  submitOnboardingRequest,
} from "@/lib/db";
import {
  buildWhatsAppDeliveryMessage,
  getShopPublicUrl,
  getSubdomainDisplayUrl,
  slugify,
} from "@/lib/defaults";
import { sendAdminNewRegistrationEmail } from "@/lib/emailjs";
import { parseStockSpreadsheetBuffer } from "@/lib/excel";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const onboardingSchema = z.object({
  store_name: z.string().min(2, "Store name must be at least 2 characters").max(160),
  shop_type: z.enum(["retail", "hospital"]).default("retail"),
  template: z
    .enum(["emerald", "navy", "teal", "saffron", "indigo", "minimal"])
    .default("emerald"),
  plan_tier: z
    .enum(["budget", "starter", "autosync", "enterprise"])
    .default("autosync"),
  phone: z
    .string()
    .transform((v) => {
      const digits = v.replace(/[^0-9]/g, "");
      if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
      if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
      return digits;
    })
    .refine((v) => /^[6-9]\d{9}$/.test(v), {
      message: "Enter a valid 10-digit Indian mobile number starting with 6–9.",
    }),
  email: z.string().trim().email("Enter a valid email address").max(160),
  form_20: z.string().min(3, "Drug Licence Form 20 is required").max(80),
  form_21: z.string().min(3, "Drug Licence Form 21 is required").max(80),
  owner_name: z.string().min(2, "Licence holder name is required").max(120),
  pharmacist_name: z.string().min(2, "Pharmacist name is required").max(120),
  uppc_reg_no: z.string().min(3, "UPPC registration number is required").max(60),
  address: z.string().min(8, "Please enter full licensed premises address").max(300),
  city: z.string().max(80).optional(),
  consent_accepted: z.boolean().refine((v) => v === true, {
    message: "Please confirm pharmacist consent and data accuracy.",
  }),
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
    const contentType = req.headers.get("content-type") || "";
    let rawPayload: Record<string, unknown>;
    let stockFile: File | null = null;
    let photoFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      rawPayload = {
        store_name: String(fd.get("store_name") || ""),
        shop_type: String(fd.get("shop_type") || "retail"),
        template: String(fd.get("template") || "emerald"),
        plan_tier: String(fd.get("plan_tier") || "autosync"),
        phone: String(fd.get("phone") || ""),
        email: String(fd.get("email") || ""),
        form_20: String(fd.get("form_20") || ""),
        form_21: String(fd.get("form_21") || ""),
        owner_name: String(fd.get("owner_name") || ""),
        pharmacist_name: String(fd.get("pharmacist_name") || ""),
        uppc_reg_no: String(fd.get("uppc_reg_no") || ""),
        address: String(fd.get("address") || ""),
        city: String(fd.get("city") || ""),
        consent_accepted: fd.get("consent_accepted") === "true",
      };
      const maybeFile = fd.get("stock_file");
      if (maybeFile instanceof File && maybeFile.size > 0) {
        stockFile = maybeFile;
      }
      const maybePhoto = fd.get("pharmacist_photo");
      if (maybePhoto instanceof File && maybePhoto.size > 0) {
        photoFile = maybePhoto;
      }
    } else {
      rawPayload = await req.json();
    }

    const parsed = onboardingSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Please check all required fields.",
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    // Validate stock file before creating the shop if provided
    let parsedStock:
      | ReturnType<typeof parseStockSpreadsheetBuffer>
      | null = null;
    if (stockFile) {
      const lower = stockFile.name.toLowerCase();
      if (
        !lower.endsWith(".xlsx") &&
        !lower.endsWith(".xls") &&
        !lower.endsWith(".csv")
      ) {
        return NextResponse.json(
          { error: "Medicine file must be Excel (.xlsx, .xls) or CSV (.csv)." },
          { status: 400 }
        );
      }
      if (stockFile.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Medicine stock file must be smaller than 5 MB." },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(await stockFile.arrayBuffer());
      parsedStock = parseStockSpreadsheetBuffer(buffer, stockFile.name);
      if (parsedStock.rows.length === 0) {
        return NextResponse.json(
          {
            error:
              "Uploaded medicine file has no valid rows. Use the Blank Template and add at least one medicine brand name.",
          },
          { status: 400 }
        );
      }
    }

    // Validate & upload optional pharmacist profile photo
    let pharmacistPhotoUrl = "";
    if (photoFile) {
      const ext = ALLOWED_PHOTO_TYPES[photoFile.type];
      if (!ext) {
        return NextResponse.json(
          { error: "Profile photo must be JPG, PNG, or WebP." },
          { status: 400 }
        );
      }
      if (photoFile.size > 3 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Profile photo must be smaller than 3 MB." },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(await photoFile.arrayBuffer());
      const fileName = `${slugify(parsed.data.store_name)}-${Date.now()}.${ext}`;
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin();
        const { error: uploadErr } = await sb.storage
          .from("pharmacist-photos")
          .upload(fileName, buffer, {
            contentType: photoFile.type,
            upsert: true,
          });
        if (!uploadErr) {
          const { data } = sb.storage.from("pharmacist-photos").getPublicUrl(fileName);
          pharmacistPhotoUrl = data.publicUrl;
        }
      } else {
        try {
          const uploadsDir = path.join(process.cwd(), "public", "uploads");
          await fs.mkdir(uploadsDir, { recursive: true });
          await fs.writeFile(path.join(uploadsDir, fileName), buffer);
          pharmacistPhotoUrl = `/uploads/${fileName}`;
        } catch {
          pharmacistPhotoUrl = `data:${photoFile.type};base64,${buffer.toString("base64")}`;
        }
      }
    }

    const { request, shop } = await submitOnboardingRequest({
      ...parsed.data,
      pharmacist_photo_url: pharmacistPhotoUrl,
    });
    revalidatePath("/admin");
    revalidatePath("/admin/shops");
    revalidatePath("/admin/leads");

    let importedMedicines = 0;
    if (parsedStock && parsedStock.rows.length > 0) {
      const res = await replaceMedicinesBulk(shop.id, parsedStock.rows, {
        mode: "replace",
        detectedFormat: parsedStock.detectedFormat,
        performed_by: "Public Onboarding Upload",
      });
      importedMedicines = res.imported;
    }

    // Compute real request origin so QR codes work on Netlify, Vercel, or custom domains
    const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "") || "https";
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    const origin = host ? `${proto}://${host}` : undefined;

    const liveUrl = getShopPublicUrl(shop.slug, shop.custom_domain, origin);
    const subdomainUrl = getSubdomainDisplayUrl(shop.slug);
    const whatsappMessage = buildWhatsAppDeliveryMessage(shop, liveUrl);

    // Send new registration alert email to Admin (care.dawaup@gmail.com) via EmailJS
    const baseOrigin = origin || process.env.NEXT_PUBLIC_APP_URL || "https://dawaup.in";
    const emailResult = await sendAdminNewRegistrationEmail({
      storeName: parsed.data.store_name,
      ownerName: parsed.data.owner_name,
      phone: parsed.data.phone,
      clientEmail: parsed.data.email,
      city: parsed.data.city || "Uttar Pradesh",
      form20: parsed.data.form_20,
      form21: parsed.data.form_21,
      pharmacistName: parsed.data.pharmacist_name,
      uppcRegNo: parsed.data.uppc_reg_no,
      planTier: parsed.data.plan_tier,
      address: parsed.data.address,
      adminLeadsUrl: `${baseOrigin.replace(/\/$/, "")}/admin/leads`,
      importedMedicines,
    });

    return NextResponse.json(
      {
        request,
        shop,
        liveUrl,
        subdomainUrl,
        whatsappMessage,
        importedMedicines,
        uploadedFormat: parsedStock?.detectedFormat || null,
        adminEmailSent: emailResult.sent,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create shop";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
