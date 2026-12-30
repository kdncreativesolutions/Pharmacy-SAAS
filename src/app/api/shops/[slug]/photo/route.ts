import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getShopBySlug, updateShop } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slug } = await context.params;
    const shop = await getShopBySlug(slug, { includeUnpublished: true });
    if (!shop) {
      return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are allowed" },
        { status: 400 }
      );
    }

    if (file.size > 3 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Photo must be under 3 MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${shop.slug}-${Date.now()}.${ext}`;
    let publicUrl = "";

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { error: uploadErr } = await sb.storage
        .from("pharmacist-photos")
        .upload(fileName, buffer, {
          contentType: file.type,
          upsert: true,
        });
      if (uploadErr) {
        return NextResponse.json({ error: uploadErr.message }, { status: 500 });
      }
      const { data } = sb.storage.from("pharmacist-photos").getPublicUrl(fileName);
      publicUrl = data.publicUrl;
    } else {
      try {
        const uploadsDir = path.join(process.cwd(), "public", "uploads");
        await fs.mkdir(uploadsDir, { recursive: true });
        await fs.writeFile(path.join(uploadsDir, fileName), buffer);
        publicUrl = `/uploads/${fileName}`;
      } catch {
        // Serverless read-only fallback: inline base64 data URI for demo mode
        publicUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
      }
    }

    await updateShop(slug, {
      pharmacist_photo_url: publicUrl,
      performed_by: "Master Admin",
    });

    return NextResponse.json({ ok: true, url: publicUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
