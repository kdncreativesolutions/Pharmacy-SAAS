import { NextResponse } from "next/server";
import { getAdminSessionRemainingSeconds } from "@/lib/auth";
import { getDataBackendName } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const remainingSeconds = await getAdminSessionRemainingSeconds();
  return NextResponse.json(
    {
      authenticated: remainingSeconds > 0,
      remainingSeconds,
      backend: getDataBackendName(),
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
