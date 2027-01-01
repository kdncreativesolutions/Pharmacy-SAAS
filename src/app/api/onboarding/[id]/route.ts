import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  deleteOnboardingRequest,
  updateOnboardingStatus,
} from "@/lib/db";

const patchSchema = z.object({
  status: z.enum(["pending", "approved", "archived"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const json = await req.json();
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await updateOnboardingStatus(id, parsed.data.status);
  if (!updated) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  // Client approval emails are temporarily disabled; only Admin receives registration alerts.
  const emailSent = false;
  const emailSkipped = true;
  const emailError: string | undefined = undefined;

  revalidatePath("/admin");
  revalidatePath("/admin/shops");
  revalidatePath("/admin/leads");
  revalidatePath("/", "layout");
  return NextResponse.json({
    request: updated,
    emailSent,
    emailSkipped,
    emailError,
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const deleted = await deleteOnboardingRequest(id);
  if (!deleted) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  revalidatePath("/admin");
  revalidatePath("/admin/leads");
  return NextResponse.json({ ok: true });
}
