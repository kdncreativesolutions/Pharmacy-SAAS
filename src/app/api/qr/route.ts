import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(req: NextRequest) {
  const rawUrl = (req.nextUrl.searchParams.get("url") || "").trim();
  const format = (req.nextUrl.searchParams.get("format") || "png").toLowerCase();

  if (!rawUrl || (!rawUrl.startsWith("http://") && !rawUrl.startsWith("https://"))) {
    return NextResponse.json(
      { error: "Valid http/https url parameter is required" },
      { status: 400 }
    );
  }

  // Validate URL syntax strictly before encoding
  let targetUrl: string;
  try {
    targetUrl = new URL(rawUrl).toString();
  } catch {
    return NextResponse.json({ error: "Malformed URL" }, { status: 400 });
  }

  try {
    if (format === "svg") {
      const svg = await QRCode.toString(targetUrl, {
        type: "svg",
        errorCorrectionLevel: "M",
        width: 360,
        margin: 3,
        color: { dark: "#0f172a", light: "#ffffff" },
      });

      return new NextResponse(svg, {
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    const buffer = await QRCode.toBuffer(targetUrl, {
      errorCorrectionLevel: "M",
      width: 600,
      margin: 3,
      color: { dark: "#0f172a", light: "#ffffff" },
    });

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate QR code" },
      { status: 500 }
    );
  }
}
