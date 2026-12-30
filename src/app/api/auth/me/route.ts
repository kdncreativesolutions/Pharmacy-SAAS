import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDataBackendName } from "@/lib/supabase";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    backend: getDataBackendName(),
  });
}
